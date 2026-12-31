-- For the isolated pilot only. Browser proof hashes are never accepted as credentials.
CREATE TABLE IF NOT EXISTS dc_pilot_operator(
 digest TEXT PRIMARY KEY CHECK(length(digest)=64),
 expires INTEGER NOT NULL
) STRICT;