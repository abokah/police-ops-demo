--
-- PostgreSQL database dump
--

\restrict 72KZeioTg9NLGAeFlhCoTMwwzyBFGDaBO87ZeShevenpNDmCQOhwEnH0corukC8

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: backup_request_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.backup_request_messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    backup_request_id uuid NOT NULL,
    sender_officer_id uuid,
    message_text text NOT NULL,
    sent_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: backup_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.backup_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    officer_id uuid NOT NULL,
    latitude double precision NOT NULL,
    longitude double precision NOT NULL,
    requested_at timestamp without time zone DEFAULT now() NOT NULL,
    status text NOT NULL,
    notes text,
    severity text,
    assigned_unit text,
    eta_minutes integer,
    responder_latitude double precision,
    responder_longitude double precision,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: backup_severity_lookup; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.backup_severity_lookup (
    code text NOT NULL,
    label text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    active boolean DEFAULT true NOT NULL
);


--
-- Name: backup_status_lookup; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.backup_status_lookup (
    code text NOT NULL,
    label text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    active boolean DEFAULT true NOT NULL
);


--
-- Name: citations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.citations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    citation_number text NOT NULL,
    traffic_stop_id uuid NOT NULL,
    violation_code text NOT NULL,
    issue_type text NOT NULL,
    amount_assessed numeric(12,2) NOT NULL,
    amount_outstanding numeric(12,2) NOT NULL,
    currency text DEFAULT 'GMD'::text NOT NULL,
    status text NOT NULL,
    issued_at timestamp without time zone DEFAULT now() NOT NULL,
    notes text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    due_at timestamp without time zone
);


--
-- Name: citizen_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.citizen_reports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    report_number text NOT NULL,
    citizen_user_id uuid,
    category text NOT NULL,
    description text NOT NULL,
    latitude double precision,
    longitude double precision,
    location_text text,
    status text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: dispatch_status_lookup; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.dispatch_status_lookup (
    code text NOT NULL,
    label text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    active boolean DEFAULT true NOT NULL
);


--
-- Name: help_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.help_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    request_number text NOT NULL,
    citizen_user_id uuid,
    urgency_level text NOT NULL,
    request_type text NOT NULL,
    description text NOT NULL,
    latitude double precision,
    longitude double precision,
    location_text text,
    status text NOT NULL,
    assigned_unit_id uuid,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: incident_parties; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.incident_parties (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    incident_id uuid NOT NULL,
    person_id uuid NOT NULL,
    role text NOT NULL,
    notes text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: incident_party_roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.incident_party_roles (
    code text NOT NULL,
    label text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    active boolean DEFAULT true NOT NULL
);


--
-- Name: incident_status_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.incident_status_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    incident_id uuid NOT NULL,
    status text NOT NULL,
    review_notes text,
    rejection_reason text,
    updated_by_officer_id uuid,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: incident_status_lookup; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.incident_status_lookup (
    code text NOT NULL,
    label text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    active boolean DEFAULT true NOT NULL
);


--
-- Name: incidents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.incidents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    incident_number text NOT NULL,
    incident_type text NOT NULL,
    status text NOT NULL,
    title text NOT NULL,
    description text NOT NULL,
    occurred_at timestamp without time zone NOT NULL,
    reported_by_officer_id uuid,
    latitude double precision,
    longitude double precision,
    location_text text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_by_officer_id uuid,
    review_notes text,
    rejection_reason text
);


--
-- Name: officers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.officers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    police_id text NOT NULL,
    password_hash text NOT NULL,
    role text NOT NULL,
    first_name text,
    last_name text,
    badge_number text,
    rank text,
    division text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: payment_transactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payment_transactions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    citation_id uuid,
    citizen_user_id uuid,
    provider_reference text,
    payment_method text NOT NULL,
    status text NOT NULL,
    amount numeric(12,2) NOT NULL,
    currency text NOT NULL,
    paid_at timestamp without time zone,
    failure_reason text,
    raw_provider_payload jsonb,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: persons; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.persons (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    first_name text NOT NULL,
    last_name text NOT NULL,
    middle_name text,
    date_of_birth date,
    gender text,
    national_id_number text,
    tin text,
    driver_license_number text,
    primary_phone text,
    address_line text,
    city text,
    region text,
    country text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: traffic_stop_submissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.traffic_stop_submissions (
    submission_id uuid NOT NULL,
    officer_id uuid NOT NULL,
    request_payload jsonb NOT NULL,
    result_payload jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: traffic_stops; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.traffic_stops (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    stop_number text NOT NULL,
    officer_id uuid NOT NULL,
    status text NOT NULL,
    stop_reason text NOT NULL,
    latitude double precision,
    longitude double precision,
    location_text text,
    stop_started_at timestamp without time zone DEFAULT now() NOT NULL,
    stop_completed_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    driver_person_id uuid
);


--
-- Name: violation_codes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.violation_codes (
    code text NOT NULL,
    label text NOT NULL,
    description text,
    default_fine_amount numeric(12,2) DEFAULT 0 NOT NULL,
    currency text DEFAULT 'GMD'::text NOT NULL,
    points integer,
    sort_order integer DEFAULT 0 NOT NULL,
    active boolean DEFAULT true NOT NULL
);


--
-- Name: backup_request_messages backup_request_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.backup_request_messages
    ADD CONSTRAINT backup_request_messages_pkey PRIMARY KEY (id);


--
-- Name: backup_requests backup_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.backup_requests
    ADD CONSTRAINT backup_requests_pkey PRIMARY KEY (id);


--
-- Name: backup_severity_lookup backup_severity_lookup_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.backup_severity_lookup
    ADD CONSTRAINT backup_severity_lookup_pkey PRIMARY KEY (code);


--
-- Name: backup_status_lookup backup_status_lookup_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.backup_status_lookup
    ADD CONSTRAINT backup_status_lookup_pkey PRIMARY KEY (code);


--
-- Name: citations citations_citation_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.citations
    ADD CONSTRAINT citations_citation_number_key UNIQUE (citation_number);


--
-- Name: citations citations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.citations
    ADD CONSTRAINT citations_pkey PRIMARY KEY (id);


--
-- Name: citizen_reports citizen_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.citizen_reports
    ADD CONSTRAINT citizen_reports_pkey PRIMARY KEY (id);


--
-- Name: citizen_reports citizen_reports_report_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.citizen_reports
    ADD CONSTRAINT citizen_reports_report_number_key UNIQUE (report_number);


--
-- Name: dispatch_status_lookup dispatch_status_lookup_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dispatch_status_lookup
    ADD CONSTRAINT dispatch_status_lookup_pkey PRIMARY KEY (code);


--
-- Name: help_requests help_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.help_requests
    ADD CONSTRAINT help_requests_pkey PRIMARY KEY (id);


--
-- Name: help_requests help_requests_request_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.help_requests
    ADD CONSTRAINT help_requests_request_number_key UNIQUE (request_number);


--
-- Name: incident_parties incident_parties_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_parties
    ADD CONSTRAINT incident_parties_pkey PRIMARY KEY (id);


--
-- Name: incident_party_roles incident_party_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_party_roles
    ADD CONSTRAINT incident_party_roles_pkey PRIMARY KEY (code);


--
-- Name: incident_status_history incident_status_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_status_history
    ADD CONSTRAINT incident_status_history_pkey PRIMARY KEY (id);


--
-- Name: incident_status_lookup incident_status_lookup_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_status_lookup
    ADD CONSTRAINT incident_status_lookup_pkey PRIMARY KEY (code);


--
-- Name: incidents incidents_incident_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT incidents_incident_number_key UNIQUE (incident_number);


--
-- Name: incidents incidents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT incidents_pkey PRIMARY KEY (id);


--
-- Name: officers officers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.officers
    ADD CONSTRAINT officers_pkey PRIMARY KEY (id);


--
-- Name: officers officers_police_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.officers
    ADD CONSTRAINT officers_police_id_key UNIQUE (police_id);


--
-- Name: payment_transactions payment_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_transactions
    ADD CONSTRAINT payment_transactions_pkey PRIMARY KEY (id);


--
-- Name: persons persons_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.persons
    ADD CONSTRAINT persons_pkey PRIMARY KEY (id);


--
-- Name: traffic_stop_submissions traffic_stop_submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.traffic_stop_submissions
    ADD CONSTRAINT traffic_stop_submissions_pkey PRIMARY KEY (submission_id);


--
-- Name: traffic_stops traffic_stops_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.traffic_stops
    ADD CONSTRAINT traffic_stops_pkey PRIMARY KEY (id);


--
-- Name: traffic_stops traffic_stops_stop_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.traffic_stops
    ADD CONSTRAINT traffic_stops_stop_number_key UNIQUE (stop_number);


--
-- Name: violation_codes violation_codes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.violation_codes
    ADD CONSTRAINT violation_codes_pkey PRIMARY KEY (code);


--
-- Name: idx_persons_driver_license_number; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_persons_driver_license_number ON public.persons USING btree (driver_license_number);


--
-- Name: idx_persons_last_name; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_persons_last_name ON public.persons USING btree (last_name);


--
-- Name: idx_persons_national_id_number; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_persons_national_id_number ON public.persons USING btree (national_id_number);


--
-- Name: idx_persons_tin; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_persons_tin ON public.persons USING btree (tin);


--
-- Name: backup_request_messages backup_request_messages_backup_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.backup_request_messages
    ADD CONSTRAINT backup_request_messages_backup_request_id_fkey FOREIGN KEY (backup_request_id) REFERENCES public.backup_requests(id);


--
-- Name: backup_request_messages backup_request_messages_sender_officer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.backup_request_messages
    ADD CONSTRAINT backup_request_messages_sender_officer_id_fkey FOREIGN KEY (sender_officer_id) REFERENCES public.officers(id);


--
-- Name: backup_requests backup_requests_officer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.backup_requests
    ADD CONSTRAINT backup_requests_officer_id_fkey FOREIGN KEY (officer_id) REFERENCES public.officers(id);


--
-- Name: citations citations_traffic_stop_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.citations
    ADD CONSTRAINT citations_traffic_stop_id_fkey FOREIGN KEY (traffic_stop_id) REFERENCES public.traffic_stops(id);


--
-- Name: incident_parties incident_parties_incident_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_parties
    ADD CONSTRAINT incident_parties_incident_id_fkey FOREIGN KEY (incident_id) REFERENCES public.incidents(id);


--
-- Name: incident_parties incident_parties_person_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_parties
    ADD CONSTRAINT incident_parties_person_id_fkey FOREIGN KEY (person_id) REFERENCES public.persons(id);


--
-- Name: incident_status_history incident_status_history_incident_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_status_history
    ADD CONSTRAINT incident_status_history_incident_id_fkey FOREIGN KEY (incident_id) REFERENCES public.incidents(id);


--
-- Name: incident_status_history incident_status_history_updated_by_officer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_status_history
    ADD CONSTRAINT incident_status_history_updated_by_officer_id_fkey FOREIGN KEY (updated_by_officer_id) REFERENCES public.officers(id);


--
-- Name: incidents incidents_reported_by_officer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT incidents_reported_by_officer_id_fkey FOREIGN KEY (reported_by_officer_id) REFERENCES public.officers(id);


--
-- Name: incidents incidents_updated_by_officer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT incidents_updated_by_officer_id_fkey FOREIGN KEY (updated_by_officer_id) REFERENCES public.officers(id);


--
-- Name: payment_transactions payment_transactions_citation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_transactions
    ADD CONSTRAINT payment_transactions_citation_id_fkey FOREIGN KEY (citation_id) REFERENCES public.citations(id);


--
-- Name: traffic_stop_submissions traffic_stop_submissions_officer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.traffic_stop_submissions
    ADD CONSTRAINT traffic_stop_submissions_officer_id_fkey FOREIGN KEY (officer_id) REFERENCES public.officers(id);


--
-- Name: traffic_stops traffic_stops_driver_person_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.traffic_stops
    ADD CONSTRAINT traffic_stops_driver_person_id_fkey FOREIGN KEY (driver_person_id) REFERENCES public.persons(id);


--
-- Name: traffic_stops traffic_stops_officer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.traffic_stops
    ADD CONSTRAINT traffic_stops_officer_id_fkey FOREIGN KEY (officer_id) REFERENCES public.officers(id);


--
-- PostgreSQL database dump complete
--

\unrestrict 72KZeioTg9NLGAeFlhCoTMwwzyBFGDaBO87ZeShevenpNDmCQOhwEnH0corukC8

