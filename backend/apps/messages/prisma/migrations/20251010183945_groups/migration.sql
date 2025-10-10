-- AlterTable
ALTER TABLE "Message" ADD COLUMN     "groupId" INTEGER,
ALTER COLUMN "contactId" DROP NOT NULL;
