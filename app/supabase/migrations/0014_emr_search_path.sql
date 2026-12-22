-- Pins the lookup path of the two EMR helpers the security advisor listed.
alter function emr_bump() set search_path = public;
alter function emr_role_scope(text) set search_path = public;
