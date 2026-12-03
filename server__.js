require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");
const path = require("path");
const Razorpay = require('razorpay');

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, "public")));

// MySQL Database Connection Pool
const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "workshop_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Initialize Razorpay instance with credentials
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,      // Your Key ID
  key_secret: process.env.RAZORPAY_KEY_SECRET // Your Key Secret
});


const crypto = require('crypto');

// 1. Allowed Origins List
// const allowedOrigins = [
//   "https://www.younghappyandhealthy.com",
//   "https://younghappyandhealthy.com", // Include both with and without 'www'
//   "http://localhost:3000", // For local development
//   "http://localhost:5173", // Vite local port (if using Vite)
//   "http://localhost:4200", // Angular local port
// ];

const allowedOrigins = [
  "https://www.blissfulholistichub.com",
  "https://blissfulholistichub.com", // Include both with and without 'www'
  "http://localhost:3000", // For local development
  "http://localhost:5173", // Vite local port (if using Vite)
  "http://localhost:4200", // Angular local port
];


app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (like Postman, Curl, or mobile apps)
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      } else {
        console.error("CORS blocked origin:", origin);
        // Pass false instead of an Error object to prevent 500 crashes
        return callback(null, false);
      }
    },
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "x-language",
      "X-Language",
      "Accept",
      "*",
    ],
    AllowedOrigins: ["*"],
    ExposeHeaders: [],
    credentials: true,
    optionsSuccessStatus: 200, // Fixes issues with legacy browsers/proxies
  }),
);

app.post('/api/verify-payment', async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  // Validate presence of required params
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ success: false, message: 'Missing payment parameters.' });
  }
  
  // Generate expected HMAC SHA256 signature
  const body = razorpay_order_id + '|' + razorpay_payment_id;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body.toString())
    .digest('hex');

  if (expectedSignature === razorpay_signature) {
    try {
      // Payment verified -> Update database record
      const updateQuery = `
        UPDATE users 
        SET payment_status = 'paid', razorpay_payment_id = ? 
        WHERE razorpay_order_id = ?
      `;
      await db.execute(updateQuery, [razorpay_payment_id, razorpay_order_id]);

      return res.status(200).json({ 
        success: true, 
        message: 'Payment verified and recorded successfully.' 
      });
    } catch (error) {
      console.error('Database update error during verification:', error);
      return res.status(500).json({ success: false, message: 'Server error updating payment status.' });
    }
  } else {
    return res.status(400).json({ success: false, message: 'Invalid payment signature.' });
  }
});

// Express route creating dynamic payment link via Razorpay API
// app.post('/api/create-payment-link', async (req, res) => {
//   try {
//     const { fullName, email, whatsappNumber } = req.body;

//     const paymentLink = await razorpay.paymentLink.create({
//       amount: 9900, // ₹99 in paise
//       currency: "INR",
//       accept_partial: false,
//       description: "Two days Bhagavadh Gita",
//       customer: {
//         name: fullName,
//         email: email,
//         contact: whatsappNumber
//       },
//       notify: {
//         sms: true,
//         email: true
//       },
//       reminder_enable: true,
//       callback_url: "https://yourwebsite.com/thank-you",
//       callback_method: "get"
//     });

//     res.json({ success: true, url: paymentLink.short_url });
//   } catch (error) {
//     res.status(500).json({ success: false, error: error.message });
//   }
// });

// Registration API Endpoint: Registers user & generates Razorpay Order
// app.post("/api/register", async (req, res) => {
//   const { fullName, email, whatsappNumber, challenges } = req.body;

  // 1. Validate required fields
  // if (!fullName || !email || !whatsappNumber) {
  //   return res.status(400).json({ 
  //     success: false, 
  //     message: "Please fill all required fields." 
  //   });
  // }

  // try {
    // 2. Insert user details into MySQL database
    // const query = `
    //   INSERT INTO users (fullName, email, whatsappNumber, challenges) 
    //   VALUES (?, ?, ?, ?)
    // `;
    // await db.execute(query, [fullName, email, whatsappNumber, challenges || ""]);

    // 3. Define Razorpay order options (₹99 = 9900 paise)
    // const options = {
    //   amount: 9900, 
    //   currency: "INR",
    //   receipt: `receipt_${Date.now()}`,
    //   notes: {
    //     fullName,
    //     email,
    //     whatsappNumber
    //   }
    // };

    // 4. Generate order ID via Razorpay SDK
    // const order = await razorpay.orders.create(options);

    // Store razorpay_order_id alongside the registered user
// await db.execute(
//   'UPDATE users SET razorpay_order_id = ? WHERE email = ?', 
//   [order.id, email]
// );

    // 5. Send order details and public key back to frontend
    // return res.status(201).json({
    //   success: true,
    //   message: "Registration successful! Proceed to payment.",
    //   key_id: process.env.RAZORPAY_KEY_ID,
    //   amount: order.amount,
    //   currency: order.currency,
    //   name: "Two days Bhagavadh Gita",
    //   description: "Registration Fee",
    //   order_id: order.id
    // });

  // } catch (error) {
    // Handle duplicate registration emails gracefully
//     if (error.code === "ER_DUP_ENTRY") {
//       return res.status(409).json({ 
//         success: false, 
//         message: "This email is already registered." 
//       });
//     }

//     console.error("Registration & Order Creation Error:", error);
//     return res.status(500).json({ 
//       success: false, 
//       message: "Server error during registration. Please try again." 
//     });
//   }
// });

// app.post("/api/register", async (req, res) => {
//   const { fullName, email, whatsappNumber, challenges, language, amount, coursename } = req.body;

  
//   if (!fullName || !email || !whatsappNumber) {
//     return res.status(400).json({ 
//       success: false, 
//       message: "Please fill all required fields." 
//     });
//   }

//   try {
  
//     const query = `
//       INSERT INTO users (fullName, email, whatsappNumber, challenges, language, amount, coursename) 
//       VALUES (?, ?, ?, ?, ?, ?, ?)
//     `;
//     await db.execute(query, [fullName, email, whatsappNumber, challenges, language, amount, coursename || ""]);

  
//     const options = {
//       amount: amount, 
//       currency: "INR",
//       receipt: `receipt_${Date.now()}`,
//       notes: {
//         fullName,
//         email,
//         whatsappNumber,
//         language,
//         coursename
//       }
//     };

  
//     const order = await razorpay.orders.create(options);

  
//     await db.execute(
//       'UPDATE users SET razorpay_order_id = ? WHERE email = ? ORDER BY id DESC LIMIT 1', 
//       [order.id, email]
//     );

  
//     return res.status(201).json({
//       success: true,
//       message: "Registration successful! Proceed to payment.",
//       key_id: process.env.RAZORPAY_KEY_ID,
//       amount: order.amount,
//       currency: order.currency,
//       coursename: coursename,
//       description: "Registration Fee",
//       order_id: order.id
//     });

//   } catch (error) {
//     console.error("Registration & Order Creation Error:", error);
//     return res.status(500).json({ 
//       success: false, 
//       message: "Server error during registration. Please try again." 
//     });
//   }
// });


app.post("/api/register", async (req, res) => {
  const {
    fullName,
    email,
    whatsappNumber,
    challenges = null,
    language = "English",
    amount,
    coursename = "",
  } = req.body;

  // 1. Validate required fields
  if (!fullName || !email || !whatsappNumber) {
    return res.status(400).json({
      success: false,
      message: "Please fill all required fields.",
    });
  }

  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({
      success: false,
      message: "Valid payment amount is required.",
    });
  }

  try {
    // 2. Insert user details with explicit null instead of undefined
    const query = `
      INSERT INTO users (fullName, email, whatsappNumber, challenges, language, amount, coursename)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const [insertResult] = await db.execute(query, [
      fullName.trim(),
      email.trim(),
      whatsappNumber.trim(),
      challenges ?? null,
      language ?? "English",
      numericAmount,
      coursename ?? "",
    ]);

    // 3. Create Razorpay order (amount in paise)
    const order = await razorpay.orders.create({
      amount: numericAmount,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
      notes: {
        fullName: fullName.trim(),
        email: email.trim(),
        whatsappNumber: whatsappNumber.trim(),
        language: language ?? "English",
        coursename: coursename ?? "",
      },
    });

    // 4. Attach razorpay_order_id to the exact row just inserted
    await db.execute(
      "UPDATE users SET razorpay_order_id = ? WHERE id = ?",
      [order.id, insertResult.insertId]
    );

    return res.status(201).json({
      success: true,
      message: "Registration successful! Proceed to payment.",
      key_id: process.env.RAZORPAY_KEY_ID,
      amount: order.amount,
      currency: order.currency,
      coursename: coursename ?? "",
      description: "Registration Fee",
      order_id: order.id,
    });
  } catch (error) {
    console.error("Registration & Order Creation Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error during registration. Please try again.",
    });
  }
});

// GET Route: Fetch all users from the users table
app.get('/api/users', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        id, 
        fullName, 
        email, 
        whatsappNumber, 
        challenges, 
        created_at, 
        razorpay_order_id, 
        razorpay_payment_id, 
        payment_status,
        whatsapp_joined,      
        language,
        amount,
        coursename
      FROM users 
      ORDER BY id DESC
    `);

    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows
    });
  } catch (error) {
    console.error('Database Query Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch users from database',
      error: error.message
    });
  }
});

app.post("/api/whatsapp-joined", async (req, res) => {
  const { email, whatsapp_joined } = req.body;

  if (!email) {
    return res.status(400).json({ success: false, message: "Email is required." });
  }

  try {
    // If 'whatsapp_joined' is passed from frontend, use it. Otherwise, default to TRUE.
    const statusValue = whatsapp_joined !== undefined ? whatsapp_joined : true;

    const query = `UPDATE users SET whatsapp_joined = ? WHERE email = ?`;
    const [result] = await db.execute(query, [statusValue, email]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    return res.json({ success: true, message: "WhatsApp join status updated successfully." });

  } catch (error) {
    console.error("WhatsApp Status Update Error:", error);
    return res.status(500).json({ success: false, message: "Server error." });
  }
});

const PLAN_AMOUNTS_PAISE = {
  "One Month Plan": 199900,
  "Two Months Plan": 399900,
  "Three Months Plan": 599900,
};

// Before 3rd December 2026 in IST (+05:30) regardless of server OS timezone
//  Date("2026-12-03T00:00:00+05:30")
const EARLY_BIRD_CUTOFF_IST = new new Date("2026-12-04T00:00:00+05:30");
const EARLY_BIRD_DISCOUNT_PAISE = 50000; // Rs 500 = 50,000 paise

function resolveOrderAmountPaise(coursename, fallbackAmount) {
  const basePaise = PLAN_AMOUNTS_PAISE[coursename] ?? Number(fallbackAmount);
  if (!Number.isFinite(basePaise) || basePaise <= 0) {
    return { valid: false, amount: 0, baseAmount: 0, earlyBirdApplied: false };
  }

  // Uses server clock compared against explicit IST cutoff
  const earlyBirdApplied = new Date() < EARLY_BIRD_CUTOFF_IST;
  const finalAmount = earlyBirdApplied
    ? Math.max(basePaise - EARLY_BIRD_DISCOUNT_PAISE, 100)
    : basePaise;

  return {
    valid: true,
    amount: Math.round(finalAmount),
    baseAmount: Math.round(basePaise),
    earlyBirdApplied,
  };
}

app.get("/api/offer-status", (req, res) => {
  const earlyBirdActive = new Date() < EARLY_BIRD_CUTOFF_IST;  
  res.json({
    earlyBirdActive,
    discountPaise: earlyBirdActive ? EARLY_BIRD_DISCOUNT_PAISE : 0,
    discountLabel: "Rs 500/-",
    cutoffIst: "2026-12-03T00:00:00+05:30",
  });
});

// Simple role check (replace with JWT / session middleware in production)
function requireAdmin(req, res, next) {
  const role = String(req.headers['x-user-role'] || req.body?.role || '').toLowerCase();
  if (role !== 'admin') {
    return res.status(403).json({ message: 'Forbidden: Admin access required' });
  }
  next();
}

function isValidUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// GET /api/products — Fetch all products

const PRODUCT_SELECT =
  "SELECT id, name, price, image_url AS imageUrl, purchase_url AS purchaseUrl FROM products";

// GET /api/products — Fetch all products
app.get("/api/products", async (req, res) => {
  try {
    const [rows] = await db.execute(`${PRODUCT_SELECT} ORDER BY id DESC`);
    
    return res.json({
      success: true,
      products: rows,
    });
  } catch (error) {
    console.error("GET /api/products error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching products.",
    });
  }
});

// POST /api/products — Create product (Admin only)
app.post("/api/products", async (req, res) => {
  const name = String(req.body?.name ?? "").trim();
  const numericPrice = Number(req.body?.price);
  const imageUrl = String(req.body?.imageUrl ?? "").trim();
  const purchaseUrl = String(req.body?.purchaseUrl ?? "").trim();

  if (!name) {
    return res.status(400).json({
      success: false,
      message: "Product name is required.",
    });
  }

  if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
    return res.status(400).json({
      success: false,
      message: "Valid product price greater than 0 is required.",
    });
  }

  if (!isValidUrl(imageUrl)) {
    return res.status(400).json({
      success: false,
      message: "Valid image URL is required.",
    });
  }

  if (!isValidUrl(purchaseUrl)) {
    return res.status(400).json({
      success: false,
      message: "Valid purchase site URL is required.",
    });
  }

  try {
    const [insertResult] = await db.execute(
      "INSERT INTO products (name, price, image_url, purchase_url) VALUES (?, ?, ?, ?)",
      [name, numericPrice, imageUrl, purchaseUrl]
    );

    const [createdRows] = await db.execute(`${PRODUCT_SELECT} WHERE id = ?`, [
      insertResult.insertId,
    ]);

    return res.status(201).json({
      success: true,
      message: "Product created successfully.",
      product: createdRows[0],
    });
  } catch (error) {
    console.error("POST /api/products error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while creating product.",
    });
  }
});

// PUT /api/products/:id — Update product (Admin only)
app.put("/api/products/:id", async (req, res) => {
  const id = Number(req.params.id);
  const name = String(req.body?.name ?? "").trim();
  const numericPrice = Number(req.body?.price);
  const imageUrl = String(req.body?.imageUrl ?? "").trim();
  const purchaseUrl = String(req.body?.purchaseUrl ?? "").trim();

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid product ID.",
    });
  }

  if (!name) {
    return res.status(400).json({
      success: false,
      message: "Product name is required.",
    });
  }

  if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
    return res.status(400).json({
      success: false,
      message: "Valid product price greater than 0 is required.",
    });
  }

  if (!isValidUrl(imageUrl)) {
    return res.status(400).json({
      success: false,
      message: "Valid image URL is required.",
    });
  }

  if (!isValidUrl(purchaseUrl)) {
    return res.status(400).json({
      success: false,
      message: "Valid purchase site URL is required.",
    });
  }

  try {
    const [updateResult] = await db.execute(
      "UPDATE products SET name = ?, price = ?, image_url = ?, purchase_url = ? WHERE id = ?",
      [name, numericPrice, imageUrl, purchaseUrl, id]
    );

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const [updatedRows] = await db.execute(`${PRODUCT_SELECT} WHERE id = ?`, [id]);

    return res.json({
      success: true,
      message: "Product updated successfully.",
      product: updatedRows[0],
    });
  } catch (error) {
    console.error("PUT /api/products/:id error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while updating product.",
    });
  }
});

// DELETE /api/products/:id — Delete product (Admin only)
app.delete("/api/products/:id",  async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid product ID.",
    });
  }

  try {
    const [deleteResult] = await db.execute(
      "DELETE FROM products WHERE id = ?",
      [id]
    );

    if (deleteResult.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    return res.json({
      success: true,
      message: "Product deleted successfully.",
      id,
    });
  } catch (error) {
    console.error("DELETE /api/products/:id error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while deleting product.",
    });
  }
});


const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));