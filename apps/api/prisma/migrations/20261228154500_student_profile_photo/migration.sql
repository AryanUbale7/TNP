CREATE TABLE "StudentProfilePhoto" (
    "profileId" UUID NOT NULL,
    "jpeg" BYTEA NOT NULL,
    CONSTRAINT "StudentProfilePhoto_pkey" PRIMARY KEY ("profileId")
);

ALTER TABLE "StudentProfilePhoto"
ADD CONSTRAINT "StudentProfilePhoto_profileId_fkey"
FOREIGN KEY ("profileId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
