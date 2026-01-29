const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

// File path for persisting data
const DATA_FILE = path.join(__dirname, '.data.json');

// In-memory data stores
let users = [];
let appointments = [];
let reports = [];
let aiAnalyses = [];
let chats = [];

// Save data to file
const saveDataToFile = () => {
  try {
    const data = { users, appointments, reports, aiAnalyses, chats };
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Failed to save data:', error.message);
  }
};

// Load data from file
const loadDataFromFile = () => {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      users = data.users || [];
      appointments = data.appointments || [];
      reports = data.reports || [];
      aiAnalyses = data.aiAnalyses || [];
      chats = data.chats || [];
      console.log('📂 Data loaded from file');
      console.log(`   Users: ${users.length}, Appointments: ${appointments.length}`);
      return true;
    }
  } catch (error) {
    console.error('Failed to load data:', error.message);
  }
  return false;
};

// Initialize with sample data
const initializeSampleData = async () => {
  // Try to load from file first
  if (loadDataFromFile()) {
    return;
  }
  
  // Sample users
  const hashedPassword = await bcrypt.hash('password123', 10);
  
  users = [
    {
      _id: '1',
      name: 'John Patient',
      email: 'patient@example.com',
      password: hashedPassword,
      role: 'patient',
      phone: '+1234567890',
      dateOfBirth: new Date('1990-01-15').toISOString(),
      bloodGroup: 'O+',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: '2',
      name: 'Sarah Smith',
      email: 'doctor@example.com',
      password: hashedPassword,
      role: 'doctor',
      phone: '+1234567891',
      specialization: 'Cardiology',
      licenseNumber: 'MD12345',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: '3',
      name: 'Michael Johnson',
      email: 'doctor2@example.com',
      password: hashedPassword,
      role: 'doctor',
      phone: '+1234567892',
      specialization: 'General Medicine',
      licenseNumber: 'MD12346',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: '4',
      name: 'Admin User',
      email: 'admin@example.com',
      password: hashedPassword,
      role: 'admin',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  // Sample appointments - use future dates
  const today = new Date();
  const nextWeek = new Date(today);
  nextWeek.setDate(today.getDate() + 7);
  const nextMonth = new Date(today);
  nextMonth.setDate(today.getDate() + 30);

  appointments = [
    {
      _id: '1',
      patient: '1',
      doctor: '2',
      appointmentDate: nextWeek.toISOString(),
      appointmentTime: '10:00',
      status: 'confirmed',
      reason: 'Regular checkup',
      symptoms: 'Mild headache',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: '2',
      patient: '1',
      doctor: '3',
      appointmentDate: nextMonth.toISOString(),
      appointmentTime: '14:00',
      status: 'pending',
      reason: 'Follow-up consultation',
      symptoms: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  // Sample AI analyses
  aiAnalyses = [
    {
      _id: '1',
      patient: '1',
      inputType: 'symptoms',
      userInput: 'Persistent headaches with mild nausea.',
      aiResponse: {
        possibleDiagnosis: [
          { condition: 'Tension Headache', probability: 0.7 },
          { condition: 'Migraine', probability: 0.3 },
        ],
        severity: 'medium',
        recommendedActions: ['Rest', 'Stay hydrated', 'Consult doctor if persists'],
        confidence: 75,
      },
      aiModel: 'gpt-4',
      isReviewed: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  console.log('✅ Sample data initialized');
  console.log(`   Users: ${users.length}, Appointments: ${appointments.length}`);
  
  // Save initial data
  saveDataToFile();
};

// Initialize on import
let initializationPromise = initializeSampleData();

const ensureDataInitialized = async () => {
  await initializationPromise;
  return true;
};

// Helper to generate IDs
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
};

// Helper to normalize ID for comparison
const normalizeId = (id) => {
  if (!id) return '';
  if (typeof id === 'object' && id._id) return String(id._id);
  return String(id);
};

// User operations
const userStore = {
  async findOne(query) {
    if (!query || Object.keys(query).length === 0) return null;
    
    const key = Object.keys(query)[0];
    const value = query[key];
    
    if (key === 'email') {
      const normalizedValue = String(value).toLowerCase().trim();
      return users.find(u => u && String(u.email).toLowerCase().trim() === normalizedValue) || null;
    }
    
    return users.find(u => u && u[key] === value) || null;
  },

  async findById(id) {
    if (!id) return null;
    const idStr = normalizeId(id);
    return users.find(u => u && normalizeId(u._id) === idStr) || null;
  },

  async find(query = {}) {
    let result = [...users];
    
    if (query.role) {
      result = result.filter(u => u.role === query.role);
    }
    
    if (query.isActive !== undefined) {
      result = result.filter(u => u.isActive === query.isActive);
    }
    
    if (query.$or) {
      result = result.filter(u => {
        return query.$or.some(condition => {
          const key = Object.keys(condition)[0];
          const value = condition[key];
          if (value.$regex) {
            const regex = new RegExp(value.$regex, value.$options || '');
            return regex.test(u[key] || '');
          }
          return u[key] === value;
        });
      });
    }
    
    return result;
  },

  async create(data) {
    const newUser = {
      _id: generateId(),
      ...data,
      isActive: data.isActive !== undefined ? data.isActive : true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    users.push(newUser);
    saveDataToFile();
    return newUser;
  },

  async findByIdAndUpdate(id, update, options = {}) {
    if (!id) return null;
    const idStr = normalizeId(id);
    const index = users.findIndex(u => u && normalizeId(u._id) === idStr);
    if (index === -1) return null;
    
    users[index] = { ...users[index], ...update, updatedAt: new Date().toISOString() };
    saveDataToFile();
    return users[index];
  },

  async findByIdAndDelete(id) {
    if (!id) return null;
    const idStr = normalizeId(id);
    const index = users.findIndex(u => u && normalizeId(u._id) === idStr);
    if (index === -1) return null;
    const deleted = users.splice(index, 1)[0];
    saveDataToFile();
    return deleted;
  },

  async countDocuments(query = {}) {
    const filtered = await this.find(query);
    return filtered.length;
  },

  async distinct(field, query = {}) {
    const filtered = await this.find(query);
    return [...new Set(filtered.map(u => u[field]).filter(Boolean))];
  },
};

// Appointment operations
const appointmentStore = {
  async find(query = {}) {
    let result = [...appointments];
    
    if (query.patient) {
      const patientId = normalizeId(query.patient);
      result = result.filter(a => normalizeId(a.patient) === patientId);
    }
    
    if (query.doctor) {
      const doctorId = normalizeId(query.doctor);
      result = result.filter(a => normalizeId(a.doctor) === doctorId);
    }
    
    // Handle status filtering (simple value or $in operator)
    if (query.status) {
      if (typeof query.status === 'object' && query.status.$in) {
        // Handle $in operator: status: { $in: ['pending', 'confirmed'] }
        result = result.filter(a => query.status.$in.includes(a.status));
      } else {
        // Simple equality: status: 'pending'
        result = result.filter(a => a.status === query.status);
      }
    }
    
    // Handle appointmentDate filtering with $gte operator
    if (query.appointmentDate && query.appointmentDate.$gte) {
      const compareDate = new Date(query.appointmentDate.$gte);
      result = result.filter(a => new Date(a.appointmentDate) >= compareDate);
    }
    
    return result;
  },

  async findById(id) {
    if (!id) return null;
    const idStr = normalizeId(id);
    return appointments.find(a => a && normalizeId(a._id) === idStr) || null;
  },

  async create(data) {
    const newAppointment = {
      _id: generateId(),
      patient: normalizeId(data.patient),
      doctor: normalizeId(data.doctor),
      appointmentDate: data.appointmentDate,
      appointmentTime: data.appointmentTime,
      reason: data.reason || '',
      symptoms: data.symptoms || '',
      status: data.status || 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    appointments.push(newAppointment);
    console.log('📅 Appointment created:', { patient: newAppointment.patient, doctor: newAppointment.doctor });
    saveDataToFile();
    return newAppointment;
  },

  async findByIdAndUpdate(id, update, options = {}) {
    if (!id) return null;
    const idStr = normalizeId(id);
    const index = appointments.findIndex(a => a && normalizeId(a._id) === idStr);
    if (index === -1) return null;
    
    appointments[index] = { ...appointments[index], ...update, updatedAt: new Date().toISOString() };
    saveDataToFile();
    return appointments[index];
  },

  async findByIdAndDelete(id) {
    if (!id) return null;
    const idStr = normalizeId(id);
    const index = appointments.findIndex(a => a && normalizeId(a._id) === idStr);
    if (index === -1) return null;
    const deleted = appointments.splice(index, 1)[0];
    saveDataToFile();
    return deleted;
  },

  async countDocuments(query = {}) {
    const filtered = await this.find(query);
    return filtered.length;
  },

  async distinct(field, query = {}) {
    const filtered = await this.find(query);
    return [...new Set(filtered.map(a => a[field]).filter(Boolean))];
  },
};

// Report operations
const reportStore = {
  async find(query = {}) {
    let result = [...reports];
    
    if (query.patient) {
      const patientId = normalizeId(query.patient);
      result = result.filter(r => normalizeId(r.patient) === patientId);
    }
    
    if (query.doctor) {
      const doctorId = normalizeId(query.doctor);
      result = result.filter(r => normalizeId(r.doctor) === doctorId);
    }
    
    return result;
  },

  async findById(id) {
    if (!id) return null;
    const idStr = normalizeId(id);
    return reports.find(r => r && normalizeId(r._id) === idStr) || null;
  },

  async create(data) {
    const newReport = {
      _id: generateId(),
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    reports.push(newReport);
    saveDataToFile();
    return newReport;
  },

  async findByIdAndUpdate(id, update, options = {}) {
    if (!id) return null;
    const idStr = normalizeId(id);
    const index = reports.findIndex(r => r && normalizeId(r._id) === idStr);
    if (index === -1) return null;
    
    reports[index] = { ...reports[index], ...update, updatedAt: new Date().toISOString() };
    saveDataToFile();
    return reports[index];
  },

  async findByIdAndDelete(id) {
    if (!id) return null;
    const idStr = normalizeId(id);
    const index = reports.findIndex(r => r && normalizeId(r._id) === idStr);
    if (index === -1) return null;
    const deleted = reports.splice(index, 1)[0];
    saveDataToFile();
    return deleted;
  },

  async countDocuments(query = {}) {
    const filtered = await this.find(query);
    return filtered.length;
  },
};

// AI Analysis operations
const aiAnalysisStore = {
  async find(query = {}) {
    let result = [...aiAnalyses];
    
    if (query.patient) {
      const patientId = normalizeId(query.patient);
      result = result.filter(a => normalizeId(a.patient) === patientId);
    }
    
    if (query.doctor) {
      const doctorId = normalizeId(query.doctor);
      result = result.filter(a => normalizeId(a.doctor) === doctorId);
    }
    
    return result;
  },

  async findById(id) {
    if (!id) return null;
    const idStr = normalizeId(id);
    return aiAnalyses.find(a => a && normalizeId(a._id) === idStr) || null;
  },

  async create(data) {
    const newAnalysis = {
      _id: generateId(),
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    aiAnalyses.push(newAnalysis);
    saveDataToFile();
    return newAnalysis;
  },

  async findByIdAndUpdate(id, update, options = {}) {
    if (!id) return null;
    const idStr = normalizeId(id);
    const index = aiAnalyses.findIndex(a => a && normalizeId(a._id) === idStr);
    if (index === -1) return null;
    
    aiAnalyses[index] = { ...aiAnalyses[index], ...update, updatedAt: new Date().toISOString() };
    saveDataToFile();
    return aiAnalyses[index];
  },

  async countDocuments(query = {}) {
    const filtered = await this.find(query);
    return filtered.length;
  },
};

// Helper to populate references
const populate = async (doc, fields) => {
  if (!doc) return doc;
  
  const populated = { ...doc };
  
  for (const field of fields) {
    const fieldValue = populated[field];
    
    // Skip if already populated
    if (fieldValue && typeof fieldValue === 'object' && fieldValue._id && fieldValue.name) {
      continue;
    }
    
    const userId = normalizeId(fieldValue);
    if (userId) {
      const user = await userStore.findById(userId);
      if (user) {
        const { password, ...userWithoutPassword } = user;
        populated[field] = userWithoutPassword;
      } else {
        populated[field] = { _id: userId, name: 'Unknown User' };
      }
    }
  }
  
  return populated;
};

// Helper to populate array of docs
const populateMany = async (docs, fields) => {
  if (!Array.isArray(docs)) return [];
  return Promise.all(docs.map(doc => populate(doc, fields)));
};

// Function to reset data (for testing)
const resetData = async () => {
  try {
    if (fs.existsSync(DATA_FILE)) {
      fs.unlinkSync(DATA_FILE);
    }
    users = [];
    appointments = [];
    reports = [];
    aiAnalyses = [];
    chats = [];
    initializationPromise = initializeSampleData();
    await initializationPromise;
    console.log('🔄 Data reset to sample data');
  } catch (error) {
    console.error('Failed to reset data:', error.message);
  }
};

module.exports = {
  ensureDataInitialized,
  userStore,
  appointmentStore,
  reportStore,
  aiAnalysisStore,
  populate,
  populateMany,
  resetData
};
