# Hiking journal v1

The public frontend now links to journal.html. Records and preferences are browser-local localStorage data, not authenticated cloud accounts. They are never automatically published to a team. Backups support export and validated replacement imports; shared browser profiles can read the journal.

Screenshot selection is a local, temporary preview for manually checking numbers. It performs no OCR and stores no image. No historical user data is embedded in the public repository.

An explicit selection creates a bounded history summary in sessionStorage. The planner shows that exact summary and an unchecked consent box. Only checked history is appended to last_hike when generating. Current notes are preserved; combined notes over 1000 characters block submission with an actionable error. Existing Dify and Worker input names remain unchanged; no backend deployment is needed for this release.

Team memberships, selective team sharing, cloud identity/sync, automatic screenshot extraction and personalised recovery modelling remain future work. Browser QA was unavailable because the remote browser could not reach the local preview. JavaScript syntax and data validation checks passed without calling Dify.
