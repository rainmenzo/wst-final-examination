-- Add year level to each subject section. Existing section rows remain valid and can be updated in Subject Management.
alter table public.subject_sections
  add column if not exists year_level text
  check (year_level is null or year_level in ('1st Year','2nd Year','3rd Year','4th Year','5th Year'));

create index if not exists subject_sections_subject_year_idx
  on public.subject_sections (subject_id, year_level);
