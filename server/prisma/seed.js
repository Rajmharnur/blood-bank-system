import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const ALL_BLOOD_GROUPS = [
  'A_POS',
  'A_NEG',
  'B_POS',
  'B_NEG',
  'AB_POS',
  'AB_NEG',
  'O_POS',
  'O_NEG',
];

async function upsertStock(bloodBankId, stockMap) {
  for (const bloodGroup of ALL_BLOOD_GROUPS) {
    const unitsAvailable = stockMap[bloodGroup] ?? 0;
    await prisma.bloodStock.upsert({
      where: { bloodBankId_bloodGroup: { bloodBankId, bloodGroup } },
      update: { unitsAvailable },
      create: { bloodBankId, bloodGroup, unitsAvailable },
    });
  }
}

async function main() {
  console.log('Seeding Blood Bank Management System database...');

  // 1. Admin
  const adminHash = await bcrypt.hash('Admin@123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@lifelink.local' },
    update: {},
    create: {
      email: 'admin@lifelink.local',
      passwordHash: adminHash,
      role: 'ADMIN',
      status: 'APPROVED',
      phone: '+91-9000000001',
    },
  });

  // 2. Blood Banks
  const bankHash = await bcrypt.hash('Bank@123', 10);
  const bank1User = await prisma.user.upsert({
    where: { email: 'citybank@lifelink.local' },
    update: {},
    create: {
      email: 'citybank@lifelink.local',
      passwordHash: bankHash,
      role: 'BLOOD_BANK',
      status: 'APPROVED',
      phone: '+91-9000000011',
      bloodBankProfile: {
        create: {
          name: 'City Central Blood Bank',
          licenseNo: 'BB-MH-2024-001',
          address: '14 FC Road, Shivajinagar',
          area: 'Shivajinagar',
          city: 'Pune',
          lat: 18.5284,
          lng: 73.8419,
        },
      },
    },
    include: { bloodBankProfile: true },
  });

  await upsertStock(bank1User.bloodBankProfile.id, {
    A_POS: 24,
    A_NEG: 6,
    B_POS: 31,
    B_NEG: 4,
    AB_POS: 12,
    AB_NEG: 2,
    O_POS: 40,
    O_NEG: 7,
  });

  const bank2User = await prisma.user.upsert({
    where: { email: 'sahayogbank@lifelink.local' },
    update: {},
    create: {
      email: 'sahayogbank@lifelink.local',
      passwordHash: bankHash,
      role: 'BLOOD_BANK',
      status: 'APPROVED',
      phone: '+91-9000000012',
      bloodBankProfile: {
        create: {
          name: 'Sahayog Regional Blood Centre',
          licenseNo: 'BB-MH-2024-002',
          address: '22 Karve Road, Kothrud',
          area: 'Kothrud',
          city: 'Pune',
          lat: 18.5074,
          lng: 73.8077,
        },
      },
    },
    include: { bloodBankProfile: true },
  });

  await upsertStock(bank2User.bloodBankProfile.id, {
    A_POS: 15,
    A_NEG: 3,
    B_POS: 18,
    B_NEG: 5,
    AB_POS: 9,
    AB_NEG: 1,
    O_POS: 22,
    O_NEG: 4,
  });

  // 3. Hospitals
  const hospitalHash = await bcrypt.hash('Hospital@123', 10);
  const hospital1User = await prisma.user.upsert({
    where: { email: 'rubyhospital@lifelink.local' },
    update: {},
    create: {
      email: 'rubyhospital@lifelink.local',
      passwordHash: hospitalHash,
      role: 'HOSPITAL',
      status: 'APPROVED',
      phone: '+91-9000000021',
      hospitalProfile: {
        create: {
          name: 'Ruby Hall Multispeciality Hospital',
          registrationNo: 'HSP-MH-1001',
          address: '40 Sassoon Road',
          area: 'Bund Garden',
          city: 'Pune',
          lat: 18.5336,
          lng: 73.8768,
        },
      },
    },
    include: { hospitalProfile: true },
  });

  await prisma.user.upsert({
    where: { email: 'deccanmed@lifelink.local' },
    update: {},
    create: {
      email: 'deccanmed@lifelink.local',
      passwordHash: hospitalHash,
      role: 'HOSPITAL',
      status: 'APPROVED',
      phone: '+91-9000000022',
      hospitalProfile: {
        create: {
          name: 'Deccan Care Medical Center',
          registrationNo: 'HSP-MH-1002',
          address: '88 Prabhat Road, Deccan',
          area: 'Deccan',
          city: 'Pune',
          lat: 18.5167,
          lng: 73.8355,
        },
      },
    },
  });

  // 4. Donors (1 verified, 1 pending verification)
  const donorHash = await bcrypt.hash('Donor@123', 10);
  const donor1User = await prisma.user.upsert({
    where: { email: 'arjun.donor@lifelink.local' },
    update: {},
    create: {
      email: 'arjun.donor@lifelink.local',
      passwordHash: donorHash,
      role: 'DONOR',
      status: 'APPROVED',
      phone: '+91-9000000031',
      donorProfile: {
        create: {
          fullName: 'Arjun Kulkarni',
          bloodGroup: 'O_POS',
          dob: new Date('1996-05-14'),
          weightKg: 71,
          isAvailable: true,
          verificationStatus: 'TESTED_PASS',
          verifiedByBankId: bank1User.bloodBankProfile.id,
          verificationNotes: 'Hemoglobin 14.6 g/dL, cleared for donation.',
          verifiedAt: new Date(),
          area: 'Shivajinagar',
          city: 'Pune',
          lat: 18.531,
          lng: 73.844,
          lastDonationDate: new Date('2026-08-12'),
        },
      },
    },
    include: { donorProfile: true },
  });

  await prisma.user.upsert({
    where: { email: 'meera.donor@lifelink.local' },
    update: {},
    create: {
      email: 'meera.donor@lifelink.local',
      passwordHash: donorHash,
      role: 'DONOR',
      status: 'PENDING',
      phone: '+91-9000000032',
      donorProfile: {
        create: {
          fullName: 'Meera Joshi',
          bloodGroup: 'A_NEG',
          dob: new Date('1999-11-02'),
          weightKg: 58,
          isAvailable: true,
          verificationStatus: 'UNVERIFIED',
          area: 'Aundh',
          city: 'Pune',
          lat: 18.559,
          lng: 73.807,
        },
      },
    },
  });

  // 5. Requester
  const reqHash = await bcrypt.hash('Requester@123', 10);
  await prisma.user.upsert({
    where: { email: 'rohan.req@lifelink.local' },
    update: {},
    create: {
      email: 'rohan.req@lifelink.local',
      passwordHash: reqHash,
      role: 'REQUESTER',
      status: 'APPROVED',
      phone: '+91-9000000041',
      requesterProfile: {
        create: {
          fullName: 'Rohan Deshmukh',
          area: 'Viman Nagar',
          city: 'Pune',
          lat: 18.5679,
          lng: 73.9143,
        },
      },
    },
  });

  // 6. Sample donation & certificate for Arjun (idempotent check)
  const existingDonation = await prisma.donation.findFirst({
    where: { donorId: donor1User.donorProfile.id },
  });
  if (!existingDonation) {
    const donation = await prisma.donation.create({
      data: {
        donorId: donor1User.donorProfile.id,
        bloodBankId: bank1User.bloodBankProfile.id,
        bloodGroup: 'O_POS',
        units: 1,
        donatedAt: new Date('2026-08-12'),
        remarks: 'Voluntary whole blood donation camp',
      },
    });
    await prisma.certificate.create({
      data: {
        donationId: donation.id,
        certificateCode: 'CERT-2026-0001',
        issuedByBankId: bank1User.bloodBankProfile.id,
      },
    });
  }

  // 7. Sample Hospital -> Blood Bank Request (idempotent check)
  const existingReq = await prisma.bloodRequest.findFirst({
    where: { requesterUserId: hospital1User.id, targetUserId: bank1User.id },
  });
  if (!existingReq) {
    const req = await prisma.bloodRequest.create({
      data: {
        requesterUserId: hospital1User.id,
        requesterRole: 'HOSPITAL',
        targetType: 'BLOOD_BANK',
        targetUserId: bank1User.id,
        bloodGroup: 'O_NEG',
        units: 2,
        urgency: 'URGENT',
        area: 'Bund Garden',
        city: 'Pune',
        notes: 'Emergency trauma ward requirement',
        status: 'PENDING',
      },
    });

    await prisma.notification.create({
      data: {
        userId: bank1User.id,
        title: 'New Urgent Hospital Request',
        message: 'Ruby Hall Multispeciality Hospital requested 2 units of O- blood.',
        type: 'REQUEST_CREATED',
        relatedRequestId: req.id,
      },
    });
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
