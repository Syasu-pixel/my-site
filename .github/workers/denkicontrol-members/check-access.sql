SELECT n.code,n.kind,a.state AS number_hold,
 CASE WHEN i.verified_at IS NULL THEN 'unverified' ELSE 'verified' END AS email,
 COALESCE(p.revision,0) AS profile_revision
 FROM dc_number n JOIN dc_account a USING(subject)
 LEFT JOIN dc_identity i USING(subject)
 LEFT JOIN dc_profile p USING(subject)
 ORDER BY n.code;
