-- Link each instructor teaching offering to its selected subject section.
-- Existing offerings remain valid and unsectioned (NULL).

alter table public.teaching_subjects
  add column if not exists section_id uuid null
  references public.subject_sections(id) on delete set null;

create index if not exists teaching_subjects_section_id_idx
  on public.teaching_subjects(section_id);
