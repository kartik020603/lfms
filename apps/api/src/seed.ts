import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Clear existing data to be safe
  await prisma.payment.deleteMany();
  await prisma.device.deleteMany();
  await prisma.loan.deleteMany();
  await prisma.customer.deleteMany();

  // Create 3 demo customers
  const customer1 = await prisma.customer.create({
    data: {
      name: "Rajesh Kumar",
      mobileNumber: "+919876543210",
      aadhaarNumber: "123456789012",
      address: "123 Main St, Delhi",
      devices: {
        create: {
          brand: "Dell",
          model: "Inspiron 15",
          serialNumber: "DELL-12345",
          status: "RESTRICTED",
          lastSeen: new Date(),
        }
      },
      loans: {
        create: {
          loanAmount: 45000,
          downPayment: 10000,
          interest: 10,
          processingFee: 1000,
          emiAmount: 3500,
          dueDate: 5,
          outstandingAmount: 35000,
          remainingInstallments: 10,
          status: "ACTIVE"
        }
      }
    }
  });

  const customer2 = await prisma.customer.create({
    data: {
      name: "Anita Sharma",
      mobileNumber: "+919876543211",
      aadhaarNumber: "234567890123",
      address: "456 Park Avenue, Mumbai",
      devices: {
        create: {
          brand: "HP",
          model: "Pavilion",
          serialNumber: "HP-98765",
          status: "ONLINE",
          lastSeen: new Date(),
        }
      },
      loans: {
        create: {
          loanAmount: 60000,
          downPayment: 20000,
          interest: 12,
          processingFee: 1500,
          emiAmount: 4000,
          dueDate: 15,
          outstandingAmount: 40000,
          remainingInstallments: 10,
          status: "ACTIVE"
        }
      }
    }
  });

  const customer3 = await prisma.customer.create({
    data: {
      name: "Vikram Singh",
      mobileNumber: "+919876543212",
      aadhaarNumber: "345678901234",
      address: "789 Lake View, Bengaluru",
      devices: {
        create: {
          brand: "Lenovo",
          model: "ThinkPad",
          serialNumber: "LEN-554433",
          status: "OFFLINE",
          lastSeen: new Date(Date.now() - 86400000), // 1 day ago
        }
      },
      loans: {
        create: {
          loanAmount: 50000,
          downPayment: 15000,
          interest: 10,
          processingFee: 1200,
          emiAmount: 3500,
          dueDate: 28,
          outstandingAmount: 35000,
          remainingInstallments: 10,
          status: "ACTIVE"
        }
      }
    }
  });

  console.log("Database seeded successfully with 3 demo customers!");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
