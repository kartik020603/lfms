import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
  }
});

const prisma = new PrismaClient();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Routes
app.get('/', (req, res) => {
  res.json({ message: 'LFMS API is running successfully on Vercel!', status: 'ACTIVE' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ACTIVE' });
});

// === DASHBOARD STATS ===
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const totalCustomers = await prisma.customer.count();
    const totalDevices = await prisma.device.count();
    const activeLoans = await prisma.loan.count({ where: { status: 'ACTIVE' } });
    
    const loans = await prisma.loan.findMany({ select: { outstandingAmount: true } });
    const totalOutstanding = loans.reduce((sum: any, loan: any) => sum + loan.outstandingAmount, 0);

    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);

    const devicesOnline = await prisma.device.count({ 
      where: { 
        status: 'ONLINE',
        lastSeen: { gte: twoMinutesAgo }
      } 
    });
    
    const devicesOffline = await prisma.device.count({ 
      where: { 
        OR: [
          { status: 'OFFLINE' },
          { status: 'ONLINE', lastSeen: { lt: twoMinutesAgo } }
        ]
      } 
    });
    
    const devicesRestricted = await prisma.device.count({ where: { status: 'RESTRICTED' } });

    res.json({
      totalCustomers,
      totalDevices,
      activeLoans,
      totalOutstanding,
      devicesOnline,
      devicesOffline,
      devicesRestricted
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// === CUSTOMER MANAGEMENT ===
app.get('/api/customers', async (req, res) => {
  try {
    const customers = await prisma.customer.findMany({
      include: {
        devices: true,
        loans: true
      },
      orderBy: { createdAt: 'desc' }
    });

    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    customers.forEach(customer => {
      customer.devices.forEach(device => {
        if (device.status === 'ONLINE' && new Date(device.lastSeen) < twoMinutesAgo) {
          device.status = 'OFFLINE';
        }
      });
    });

    res.json(customers);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/api/customers/:id', async (req, res) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: {
        loans: { include: { payments: true } },
        devices: true
      }
    });
    if (!customer) return res.status(404).json({ error: "Customer not found" });

    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    customer.devices.forEach(device => {
      if (device.status === 'ONLINE' && new Date(device.lastSeen) < twoMinutesAgo) {
        device.status = 'OFFLINE';
      }
    });

    res.json(customer);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/customers/:id', async (req, res) => {
  try {
    const customerId = req.params.id;
    
    await prisma.$transaction(async (tx: any) => {
      // 1. Mark all devices owned by this customer as UNINSTALL
      await tx.device.updateMany({
        where: { customerId: customerId },
        data: { 
          status: 'UNINSTALL',
          customerId: null, // Unlink it so the customer can be deleted
          loanId: null
        }
      });

      // 2. Delete all payments for this customer's loans
      const loans = await tx.loan.findMany({ where: { customerId } });
      for (const loan of loans) {
        await tx.payment.deleteMany({ where: { loanId: loan.id } });
      }

      // 3. Delete all loans for this customer
      await tx.loan.deleteMany({ where: { customerId } });

      // 4. Finally, delete the customer
      await tx.customer.delete({ where: { id: customerId } });
    });

    res.json({ success: true, message: "Customer deleted and devices set to self-destruct." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/customers', async (req, res) => {
  try {
    const { name, mobileNumber, aadhaarNumber, address, deviceBrand, deviceModel, deviceSerial, outstandingAmount } = req.body;
    const initialOutstanding = Number(outstandingAmount) || 0;
    
    // Process in a transaction to handle existing devices properly
    const customer = await prisma.$transaction(async (tx: any) => {
      const newCustomer = await tx.customer.create({
        data: {
          name,
          mobileNumber,
          aadhaarNumber,
          address,
          loans: {
            create: {
              loanAmount: initialOutstanding,
              downPayment: 0,
              interest: 0,
              processingFee: 0,
              emiAmount: 0,
              dueDate: 1,
              outstandingAmount: initialOutstanding,
              remainingInstallments: 0,
              status: "ACTIVE"
            }
          }
        },
        include: { loans: true }
      });

      const activeLoan = newCustomer.loans[0];

      // Handle the device (link if exists, create if not)
      const existingDevice = await tx.device.findUnique({ where: { serialNumber: deviceSerial } });
      
      if (existingDevice) {
        await tx.device.update({
          where: { id: existingDevice.id },
          data: {
            brand: deviceBrand || existingDevice.brand,
            model: deviceModel || existingDevice.model,
            customerId: newCustomer.id,
            loanId: activeLoan.id
          }
        });
      } else {
        await tx.device.create({
          data: {
            brand: deviceBrand,
            model: deviceModel,
            serialNumber: deviceSerial,
            status: "OFFLINE",
            customerId: newCustomer.id,
            loanId: activeLoan.id
          }
        });
      }

      return tx.customer.findUnique({
        where: { id: newCustomer.id },
        include: { devices: true, loans: true }
      });
    });
    
    res.json(customer);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/customers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;
    const customer = await prisma.customer.update({
      where: { id },
      data
    });
    res.json(customer);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// === DEVICE MANAGEMENT ===
app.get('/api/devices/unassigned', async (req, res) => {
  try {
    const devices = await prisma.device.findMany({
      where: { customerId: null },
      orderBy: { createdAt: 'desc' }
    });
    
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    devices.forEach(device => {
      if (device.status === 'ONLINE' && new Date(device.lastSeen) < twoMinutesAgo) {
        device.status = 'OFFLINE';
      }
    });

    res.json(devices);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/devices/:id/assign', async (req, res) => {
  try {
    const { id } = req.params;
    const { customerId } = req.body;
    
    // Find customer's active loan to link device to it as well
    const loan = await prisma.loan.findFirst({
      where: { customerId, status: 'ACTIVE' }
    });

    const device = await prisma.device.update({
      where: { id },
      data: { 
        customerId,
        loanId: loan?.id 
      }
    });
    res.json(device);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/devices/:id/lock', async (req, res) => {
  try {
    const { id } = req.params;
    const device = await prisma.device.update({
      where: { id },
      data: { status: 'RESTRICTED' }
    });
    io.emit('device_updated', device); // Real-time push
    res.json(device);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/devices/:id/unlock', async (req, res) => {
  try {
    const { id } = req.params;
    const device = await prisma.device.update({
      where: { id },
      data: { status: 'ONLINE' }
    });
    io.emit('device_updated', device);
    res.json(device);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// === PAYMENTS MANAGEMENT ===
app.post('/api/payments', async (req, res) => {
  try {
    const { loanId, amount, paymentMethod } = req.body;
    const paymentAmount = Number(amount);

    if (!loanId || !paymentAmount) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Process payment in a transaction
    const result = await prisma.$transaction(async (tx: any) => {
      // Create payment record
      const payment = await tx.payment.create({
        data: {
          amount: paymentAmount,
          paymentMethod: paymentMethod || "CASH",
          loanId
        }
      });

      // Fetch current loan
      const loan = await tx.loan.findUnique({ where: { id: loanId } });
      if (!loan) throw new Error("Loan not found");

      // Update loan outstanding amount
      const updatedLoan = await tx.loan.update({
        where: { id: loanId },
        data: {
          outstandingAmount: Math.max(0, loan.outstandingAmount - paymentAmount),
          paidAmount: loan.paidAmount + paymentAmount
        }
      });

      return { payment, loan: updatedLoan };
    });

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// === DEVICE HEARTBEAT ===
app.post('/api/devices/heartbeat', async (req, res) => {
  try {
    const { serialNumber, version, status } = req.body;
    let device = await prisma.device.findUnique({ where: { serialNumber } });
    if (!device) {
      device = await prisma.device.create({
        data: {
          serialNumber,
          brand: 'Unknown',
          model: 'Unknown',
          agentVersion: version,
          lastSeen: new Date(),
          status: 'ONLINE'
        }
      });
    } else {
      device = await prisma.device.update({
        where: { serialNumber },
        data: {
          lastSeen: new Date(),
          agentVersion: version,
          status: device.status === 'RESTRICTED' ? 'RESTRICTED' : 'ONLINE'
        }
      });
    }
    res.json({ status: device.status });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

io.on('connection', (socket) => {
  console.log('A client connected');
  socket.on('disconnect', () => {
    console.log('Client disconnected');
  });
});

// Export for Vercel Serverless
if (process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1') {
  httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

export default app;
