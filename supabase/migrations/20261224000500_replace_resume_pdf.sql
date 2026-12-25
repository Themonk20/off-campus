create function public.replace_resume_pdf(
  p_resume_id uuid, p_version_id uuid, p_filename text, p_hash text, p_size bigint
) returns void language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  next_version integer;
begin
  perform id from public.resumes where id = p_resume_id and user_id = owner_id and archived_at is null for update;
  if not found then raise exception 'Resume unavailable'; end if;

  select coalesce(max(version_no), 0) + 1 into next_version from public.resume_versions
    where user_id = owner_id and resume_id = p_resume_id;
  insert into public.resume_versions(id, user_id, resume_id, version_no, filename, storage_path, sha256, size_bytes, mime)
    values (p_version_id, owner_id, p_resume_id, next_version, p_filename,
            owner_id::text || '/' || p_resume_id::text || '/' || p_version_id::text || '.pdf',
            p_hash, p_size, 'application/pdf');
  update public.resumes set current_version_id = p_version_id, revision = revision + 1, updated_at = now()
    where user_id = owner_id and id = p_resume_id;
end;
$$;
revoke all on function public.replace_resume_pdf(uuid, uuid, text, text, bigint) from public, anon;
grant execute on function public.replace_resume_pdf(uuid, uuid, text, text, bigint) to authenticated;
