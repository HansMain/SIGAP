import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/**
 * POIN SAKRAL:
 * Reset seluruh data lama dan hanya sisakan 1 profil sekolah dasar netral (siap dikustomisasi Admin)
 * beserta tepat 1 akun Admin Utama agar pengelola dapat mengisi sendiri seluruh data sekolah,
 * tahun ajaran, kelas, guru, orang tua, siswa, mata pelajaran, dan materi sesuai preferensi.
 */
async function main() {
  console.log("Membersihkan seluruh data lama pada database sigap_db...");

  await prisma.literacyJournal.deleteMany();
  await prisma.studentAssessment.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.literacyRule.deleteMany();
  await prisma.student.deleteMany();
  await prisma.classroomSubject.deleteMany();
  await prisma.classroom.deleteMany();
  await prisma.academicYear.deleteMany();
  await prisma.user.deleteMany();
  await prisma.school.deleteMany();

  const passwordHash = await bcrypt.hash("admin123", 10);

  const school = await prisma.school.create({
    data: {
      code: "SEKOLAH-UTAMA",
      name: "Portal Sekolah SIGAP",
      npsn: null,
      address: null,
      phone: null,
      email: null,
      defaultKkm: 75,
      isActive: true,
    },
  });

  await prisma.user.create({
    data: {
      schoolId: school.id,
      name: "Administrator Sekolah",
      email: "admin@sigap.sch.id",
      passwordHash,
      role: Role.ADMIN_SEKOLAH,
      isActive: true,
    },
  });

  console.log("Database bersih! Tersedia tepat 1 akun Admin Utama:");
  console.log("  Email : admin@sigap.sch.id");
  console.log("  Sandi : admin123");
}

main()
  .catch((e) => {
    console.error("Gagal melakukan reset & seed database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
