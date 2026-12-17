import { Response } from 'express';
import { z } from 'zod';
import { db } from '../config/db';
import type {
  CitizenAuthenticatedRequest
} from '../middleware/citizenAuth';

export async function getCitizenCitationController(
  req: CitizenAuthenticatedRequest,
  res: Response
) {
  if (!req.citizen) {
    res.status(401).json({ message: 'Citizen login required' });
    return;
  }

  const parsed = z.string().trim().min(1).max(100)
    .safeParse(req.params.citationNumber);

  if (!parsed.success) {
    res.status(400).json({ message: 'Invalid citation reference.' });
    return;
  }

  try {
    const result = await db.query(
      `SELECT
         c.id, c.citation_number, c.violation_code, c.issue_type,
         c.amount_assessed, c.amount_outstanding, c.currency,
         c.status, c.issued_at, c.due_at
       FROM citations c
       JOIN citizen_citation_access a ON a.citation_id = c.id
       WHERE c.citation_number = $1
         AND a.citizen_id = $2
         AND a.active = TRUE
       LIMIT 1`,
      [parsed.data, req.citizen.citizenId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ message: 'Citation not found' });
      return;
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("BACKEND_CITIZEN_CITATION_CONTROLLER_UNAVAILABLE_1");

    res.status(500).json({
      message: 'Could not load citation details.'
    });
  }
}

// CITIZEN_CITATION_SEARCH_MVP_V1: every result requires an active citizen grant.
const citationSearchSchema=z.object({
  by:z.enum(['citation','name','dl']),q:z.string().trim().min(2).max(100),
  limit:z.coerce.number().int().min(1).max(50).default(20),
  offset:z.coerce.number().int().min(0).max(100000).default(0)
}).strict();
const citationSearchPredicates={
  citation:"c.citation_number ILIKE $2 ESCAPE '!'",
  name:"(p.last_name ILIKE $2 ESCAPE '!' OR p.first_name ILIKE $2 ESCAPE '!' OR concat_ws(' ',p.first_name,p.last_name) ILIKE $2 ESCAPE '!')",
  dl:"p.driver_license_number ILIKE $2 ESCAPE '!'"
} as const;
export async function searchCitizenCitationsController(req:CitizenAuthenticatedRequest,res:Response){
  if(!req.citizen){res.status(401).json({message:'Citizen login required'});return;}
  const parsed=citationSearchSchema.safeParse(req.query);
  if(!parsed.success){res.status(400).json({message:'Choose a search type and enter 2 to 100 characters.'});return;}
  const {by,q,limit,offset}=parsed.data;
  // Wildcards are literal; only a hardcoded SQL predicate is selected.
  const pattern='%'+q.replace(/[!%_]/g,'!$&')+'%';
  try{
    const sql='WITH matched AS (SELECT DISTINCT c.id,c.citation_number,c.violation_code,c.issue_type, '
      +'c.amount_assessed::text AS amount_assessed,c.amount_outstanding::text AS amount_outstanding, '
      +'c.currency,c.status,c.issued_at,c.due_at FROM public.citations c '
      +'JOIN public.citizen_citation_access a ON a.citation_id=c.id '
      +'JOIN public.traffic_stops t ON t.id=c.traffic_stop_id '
      +'LEFT JOIN public.persons p ON p.id=t.driver_person_id '
      +'WHERE a.citizen_id=$1::uuid AND a.active=TRUE AND ('+citationSearchPredicates[by]+')), '
      +'page AS (SELECT * FROM matched ORDER BY issued_at DESC NULLS LAST,id DESC LIMIT $3 OFFSET $4) '
      +'SELECT (SELECT COUNT(*)::integer FROM matched) AS total, '
      +"COALESCE((SELECT jsonb_agg(to_jsonb(page) ORDER BY issued_at DESC NULLS LAST,id DESC) FROM page),'[]'::jsonb) AS items";
    const r=await db.query(sql,[req.citizen.citizenId,pattern,limit,offset]);
    if(r.rows.length!==1)throw new Error('INVALID_SEARCH_RESULT');
    const value=z.object({total:z.number().int().nonnegative(),items:z.array(z.unknown())}).strict().parse(r.rows[0]);
    if(value.items.length>limit||offset+value.items.length>Math.max(value.total,offset))throw new Error('INVALID_PAGE');
    res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Authorization');
    res.json({...value,limit,offset,hasMore:offset+value.items.length<value.total});
  }catch{console.error('CITIZEN CITATION SEARCH ERROR');res.status(500).json({message:'Could not search your authorized citations.'});}
}
