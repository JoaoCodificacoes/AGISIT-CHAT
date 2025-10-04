/*
  Warnings:

  - You are about to drop the column `userId` on the `Message` table. All the data in the column will be lost.
  - You are about to drop the `Contact` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `User` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `senderId` to the `Message` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."Contact" DROP CONSTRAINT "Contact_userAId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Contact" DROP CONSTRAINT "Contact_userBId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Message" DROP CONSTRAINT "Message_contactId_fkey";

-- DropIndex
DROP INDEX "public"."Message_userId_contactId_idx";

-- AlterTable
ALTER TABLE "Message" DROP COLUMN "userId",
ADD COLUMN     "senderId" INTEGER NOT NULL;

-- DropTable
DROP TABLE "public"."Contact";

-- DropTable
DROP TABLE "public"."User";

-- CreateIndex
CREATE INDEX "Message_senderId_contactId_idx" ON "Message"("senderId", "contactId");
