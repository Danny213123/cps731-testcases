interface User {
  userId: string;
  email: string;
  password: string;
  userType: string;
  isActive: boolean;
}

interface Artwork {
  artworkId: string;
  title: string;
  description: string;
  price: number;
  status: string;
}

interface Bid {
  bidId: string;
  auctionId: string;
  buyerId: string;
  amount: number;
}

interface Transaction {
  transactionId: string;
  buyerId: string;
  artistId: string;
  amount: number;
  status: string;
}

interface ValidationResult {
  isValid: boolean;
  error: string;
}

class ValidationService {
  validateEmail(email: string): ValidationResult {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValid = regex.test(email);
    return { isValid, error: isValid ? "" : "Invalid email" };
  }

  validatePassword(password: string): ValidationResult {
    if (password.length < 8) return { isValid: false, error: "Too short" };
    if (!/[A-Z]/.test(password)) return { isValid: false, error: "No uppercase" };
    if (!/[0-9]/.test(password)) return { isValid: false, error: "No number" };
    return { isValid: true, error: "" };
  }

  validatePrice(price: number): ValidationResult {
    if (price <= 0) return { isValid: false, error: "Invalid price" };
    return { isValid: true, error: "" };
  }

  validateBid(bid: number, currentBid: number, minIncrement: number): ValidationResult {
    if (bid <= currentBid) return { isValid: false, error: "Bid too low" };
    if (bid < currentBid + minIncrement) return { isValid: false, error: "Below increment" };
    return { isValid: true, error: "" };
  }

  validateFileFormat(filename: string): ValidationResult {
    const allowed = ["jpg", "jpeg", "png", "gif"];
    const ext = filename.split(".").pop()?.toLowerCase() || "";
    const isValid = allowed.includes(ext);
    return { isValid, error: isValid ? "" : "Invalid format" };
  }
}

class AuthenticationService {
  private users: Map<string, User> = new Map();
  private sessions: Map<string, string> = new Map();
  private validation: ValidationService;

  constructor(validation: ValidationService) {
    this.validation = validation;
  }

  register(email: string, password: string): { success: boolean; error: string } {
    if (!this.validation.validateEmail(email).isValid) {
      return { success: false, error: "Invalid email" };
    }
    if (!this.validation.validatePassword(password).isValid) {
      return { success: false, error: "Invalid password" };
    }
    if (this.users.has(email)) {
      return { success: false, error: "Email exists" };
    }
    const user: User = {
      userId: "user_" + Date.now(),
      email,
      password,
      userType: "buyer",
      isActive: true
    };
    this.users.set(email, user);
    return { success: true, error: "" };
  }

  login(email: string, password: string): { success: boolean; token: string; error: string } {
    const user = this.users.get(email);
    if (!user) return { success: false, token: "", error: "User not found" };
    if (user.password !== password) return { success: false, token: "", error: "Wrong password" };
    const token = "token_" + Date.now();
    this.sessions.set(token, user.userId);
    return { success: true, token, error: "" };
  }

  logout(token: string): boolean {
    return this.sessions.delete(token);
  }

  validateSession(token: string): boolean {
    return this.sessions.has(token);
  }
}

class ArtworkService {
  private artworks: Map<string, Artwork> = new Map();
  private validation: ValidationService;

  constructor(validation: ValidationService) {
    this.validation = validation;
  }

  upload(title: string, price: number, filename: string): { success: boolean; artworkId: string; error: string } {
    if (!this.validation.validateFileFormat(filename).isValid) {
      return { success: false, artworkId: "", error: "Invalid format" };
    }
    if (!this.validation.validatePrice(price).isValid) {
      return { success: false, artworkId: "", error: "Invalid price" };
    }
    if (title.length < 3) {
      return { success: false, artworkId: "", error: "Title too short" };
    }
    const artwork: Artwork = {
      artworkId: "art_" + Date.now(),
      title,
      description: "",
      price,
      status: "available"
    };
    this.artworks.set(artwork.artworkId, artwork);
    return { success: true, artworkId: artwork.artworkId, error: "" };
  }

  getArtwork(id: string): Artwork | null {
    return this.artworks.get(id) || null;
  }
}

class AuctionService {
  private bids: Map<string, Bid[]> = new Map();
  private validation: ValidationService;

  constructor(validation: ValidationService) {
    this.validation = validation;
  }

  placeBid(auctionId: string, buyerId: string, amount: number, currentBid: number): { success: boolean; error: string } {
    const result = this.validation.validateBid(amount, currentBid, 10);
    if (!result.isValid) return { success: false, error: result.error };
    const bid: Bid = {
      bidId: "bid_" + Date.now(),
      auctionId,
      buyerId,
      amount
    };
    const bids = this.bids.get(auctionId) || [];
    bids.push(bid);
    this.bids.set(auctionId, bids);
    return { success: true, error: "" };
  }

  getCurrentBid(auctionId: string): number {
    const bids = this.bids.get(auctionId) || [];
    if (bids.length === 0) return 0;
    return Math.max(...bids.map(b => b.amount));
  }
}

class TransactionService {
  private transactions: Map<string, Transaction> = new Map();

  process(buyerId: string, artistId: string, amount: number): { success: boolean; transactionId: string; error: string } {
    if (amount <= 0) return { success: false, transactionId: "", error: "Invalid amount" };
    const txn: Transaction = {
      transactionId: "txn_" + Date.now(),
      buyerId,
      artistId,
      amount,
      status: "completed"
    };
    this.transactions.set(txn.transactionId, txn);
    return { success: true, transactionId: txn.transactionId, error: "" };
  }

  getTransaction(id: string): Transaction | null {
    return this.transactions.get(id) || null;
  }
}

class TestRunner {
  private passed = 0;
  private failed = 0;

  assert(condition: boolean, name: string): void {
    if (condition) {
      this.passed++;
      console.log("PASSED: " + name);
    } else {
      this.failed++;
      console.log("FAILED: " + name);
    }
  }

  summary(): void {
    console.log("");
    console.log("Total: " + (this.passed + this.failed));
    console.log("Passed: " + this.passed);
    console.log("Failed: " + this.failed);
  }
}

function runTests(): void {
  const runner = new TestRunner();
  const validation = new ValidationService();
  const auth = new AuthenticationService(validation);
  const artwork = new ArtworkService(validation);
  const auction = new AuctionService(validation);
  const transaction = new TransactionService();

  console.log("TEST CASE 1: ValidationService");
  runner.assert(validation.validateEmail("user@test.com").isValid === true, "TC1.1 Valid email");
  runner.assert(validation.validateEmail("invalid").isValid === false, "TC1.2 Invalid email");
  runner.assert(validation.validatePassword("Password1").isValid === true, "TC1.3 Valid password");
  runner.assert(validation.validatePassword("weak").isValid === false, "TC1.4 Weak password");
  runner.assert(validation.validatePrice(100).isValid === true, "TC1.5 Valid price");
  runner.assert(validation.validatePrice(-50).isValid === false, "TC1.6 Negative price");
  runner.assert(validation.validateBid(150, 100, 10).isValid === true, "TC1.7 Valid bid");
  runner.assert(validation.validateBid(105, 100, 10).isValid === false, "TC1.8 Low bid");
  runner.assert(validation.validateFileFormat("art.jpg").isValid === true, "TC1.9 Valid format");
  runner.assert(validation.validateFileFormat("doc.pdf").isValid === false, "TC1.10 Invalid format");

  console.log("");
  console.log("TEST CASE 2: AuthenticationService");
  runner.assert(auth.register("user@test.com", "Password1").success === true, "TC2.1 Registration");
  runner.assert(auth.register("user@test.com", "Password2").success === false, "TC2.2 Duplicate email");
  runner.assert(auth.register("invalid", "Password1").success === false, "TC2.3 Invalid email");
  runner.assert(auth.register("new@test.com", "weak").success === false, "TC2.4 Weak password");
  const loginResult = auth.login("user@test.com", "Password1");
  runner.assert(loginResult.success === true, "TC2.5 Login");
  runner.assert(auth.login("user@test.com", "wrong").success === false, "TC2.6 Wrong password");
  runner.assert(auth.login("none@test.com", "Password1").success === false, "TC2.7 User not found");
  runner.assert(auth.validateSession(loginResult.token) === true, "TC2.8 Valid session");
  runner.assert(auth.logout(loginResult.token) === true, "TC2.9 Logout");
  runner.assert(auth.validateSession(loginResult.token) === false, "TC2.10 Invalid session");

  console.log("");
  console.log("TEST CASE 3: ArtworkService");
  const uploadResult = artwork.upload("Sunset Painting", 500, "sunset.jpg");
  runner.assert(uploadResult.success === true, "TC3.1 Upload artwork");
  runner.assert(artwork.upload("Art", 100, "art.pdf").success === false, "TC3.2 Invalid format");
  runner.assert(artwork.upload("Art", -50, "art.jpg").success === false, "TC3.3 Invalid price");
  runner.assert(artwork.upload("AB", 100, "art.jpg").success === false, "TC3.4 Short title");
  runner.assert(artwork.getArtwork(uploadResult.artworkId) !== null, "TC3.5 Get artwork");

  console.log("");
  console.log("TEST CASE 4: AuctionService");
  runner.assert(auction.placeBid("auc1", "buyer1", 100, 0).success === true, "TC4.1 First bid");
  runner.assert(auction.placeBid("auc1", "buyer2", 150, 100).success === true, "TC4.2 Higher bid");
  runner.assert(auction.placeBid("auc1", "buyer3", 120, 150).success === false, "TC4.3 Low bid");
  runner.assert(auction.placeBid("auc1", "buyer3", 155, 150).success === false, "TC4.4 Below increment");
  runner.assert(auction.getCurrentBid("auc1") === 150, "TC4.5 Current bid");

  console.log("");
  console.log("TEST CASE 5: TransactionService");
  const txnResult = transaction.process("buyer1", "artist1", 500);
  runner.assert(txnResult.success === true, "TC5.1 Process transaction");
  runner.assert(transaction.process("buyer1", "artist1", 0).success === false, "TC5.2 Zero amount");
  runner.assert(transaction.process("buyer1", "artist1", -100).success === false, "TC5.3 Negative amount");
  runner.assert(transaction.getTransaction(txnResult.transactionId) !== null, "TC5.4 Get transaction");
  runner.assert(transaction.getTransaction(txnResult.transactionId)?.status === "completed", "TC5.5 Status check");

  runner.summary();
}

runTests();
