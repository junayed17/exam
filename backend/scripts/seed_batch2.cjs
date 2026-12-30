const { MongoClient } = require("mongodb");
const fs = require("fs");
const path = require("path");

const BATCH_2 = [
  // Additional Bangladesh Bank & Banking Tech
  {
    id: "q_bb_005",
    subject: "Bangladesh ICT & IT Affairs",
    topic: "Banking Technology & Standards",
    question: "In Bangladesh Bank RTGS, what is the minimum transaction amount threshold for interbank customer funds transfers?",
    options: ["BDT 10,000", "BDT 1,00,000", "BDT 5,00,000", "BDT 10,00,000"],
    correctAnswer: "BDT 1,00,000",
    explanation: "Bangladesh Bank RTGS handles high-value and urgent transactions with a minimum customer transaction threshold of BDT 1,00,000 (with government and tax payments having no minimum threshold).",
    difficulty: "Medium",
    tags: ["Bangladesh Bank", "RTGS", "Payment Systems"],
    source: "Bangladesh Bank RTGS Rules",
    pastExams: ["Bangladesh Bank SO IT 2023", "Combined Banks IT 2022"]
  },
  {
    id: "q_bb_006",
    subject: "Bangladesh ICT & IT Affairs",
    topic: "Banking Technology & Standards",
    question: "What does the 3-digit MICR code at the bottom of a Bangladeshi bank cheque represent?",
    options: [
      "Bank code, branch code, and routing transit number",
      "Customer account number, balance, and security pin",
      "Cheque number, routing number, and transaction code",
      "SWIFT BIC, IBAN, and currency identifier"
    ],
    correctAnswer: "Cheque number, routing number, and transaction code",
    explanation: "In BACPS cheque clearing, the MICR band encodes Cheque serial number, 9-digit Routing Number (representing bank and branch), and Transaction Code.",
    difficulty: "Medium",
    tags: ["BACPS", "MICR", "Banking IT"],
    source: "Bangladesh Bank Cheque Clearing Standards",
    pastExams: ["Sonali Bank Senior Officer IT 2021"]
  },
  {
    id: "q_bb_007",
    subject: "Bangladesh ICT & IT Affairs",
    topic: "National ICT Initiatives",
    question: "Which high-tier Tier IV National Data Center in Bangladesh provides cloud infrastructure to governmental organizations and national banks?",
    options: [
      "Kaliakair National Data Center, Gazipur",
      "Mohakhali ICT Data Hub, Dhaka",
      "Bangabandhu Hi-Tech Park, Sylhet",
      "Chattogram IT Business Incubator"
    ],
    correctAnswer: "Kaliakair National Data Center, Gazipur",
    explanation: "The Tier IV National Data Center established by Bangladesh Computer Council (BCC) at Bangabandhu Hi-Tech City, Kaliakair, Gazipur is certified by Uptime Institute with 99.995% uptime availability.",
    difficulty: "Easy",
    tags: ["Data Center", "BCC", "National ICT"],
    source: "ICT Division Bangladesh",
    pastExams: ["BPSC Assistant Programmer 2022", "Bangladesh Bank AD ICT 2021"]
  },

  // Operating Systems
  {
    id: "q_os_006",
    subject: "Operating System",
    topic: "File System",
    question: "In UNIX-like file systems, what information is NOT stored inside an inode (index node)?",
    options: [
      "File size and permissions",
      "Owner UID and Group GID",
      "File name",
      "Pointers to disk data blocks"
    ],
    correctAnswer: "File name",
    explanation: "An inode contains file metadata (size, permissions, timestamps, owner, block pointers) but NOT the file name. File names and their associated inode numbers are stored in directory files.",
    difficulty: "Hard",
    tags: ["Linux", "Inode", "File System"],
    source: "Bach - Design of the UNIX Operating System",
    pastExams: ["BPSC Assistant Programmer 2023", "Bangladesh Bank SO IT 2022"]
  },
  {
    id: "q_os_007",
    subject: "Operating System",
    topic: "Memory Management",
    question: "Which page replacement algorithm suffers from Belady's Anomaly (where increasing the number of page frames leads to more page faults)?",
    options: ["FIFO (First In First Out)", "LRU (Least Recently Used)", "Optimal (OPT)", "LFU (Least Frequently Used)"],
    correctAnswer: "FIFO (First In First Out)",
    explanation: "Belady's Anomaly is a counter-intuitive phenomenon where increasing the number of physical page frames results in an increase in the number of page faults. It can occur in FIFO, but never in stack-based algorithms like LRU or Optimal.",
    difficulty: "Medium",
    tags: ["Virtual Memory", "Belady's Anomaly", "Paging"],
    source: "Silberschatz OS",
    pastExams: ["Combined Banks IT Officer 2021", "BPSC Assistant Programmer 2020"]
  },
  {
    id: "q_os_008",
    subject: "Operating System",
    topic: "Virtual Memory",
    question: "What is the primary role of the Translation Lookaside Buffer (TLB) in modern computer architectures?",
    options: [
      "To store recently executed machine instructions",
      "To act as a high-speed hardware cache for virtual-to-physical address translations",
      "To arbitrate bus conflicts between DMA and the CPU",
      "To maintain process accounting logs"
    ],
    correctAnswer: "To act as a high-speed hardware cache for virtual-to-physical address translations",
    explanation: "The TLB is an associative, high-speed hardware cache located in the Memory Management Unit (MMU) that stores recent virtual-to-physical page frame translations, avoiding costly multi-level page table lookups in RAM.",
    difficulty: "Easy",
    tags: ["TLB", "Virtual Memory", "MMU"],
    source: "Silberschatz OS",
    pastExams: ["Bangladesh Bank SO IT 2023"]
  },

  // Computer Network
  {
    id: "q_net_006",
    subject: "Computer Network",
    topic: "Transport Layer",
    question: "What is the size of the standard minimum TCP header without optional parameters?",
    options: ["16 bytes", "20 bytes", "24 bytes", "32 bytes"],
    correctAnswer: "20 bytes",
    explanation: "The standard TCP header without options is 20 bytes (5 words of 32 bits each). Similarly, the standard IPv4 header without options is 20 bytes.",
    difficulty: "Easy",
    tags: ["TCP", "Header", "Transport Layer"],
    source: "RFC 793",
    pastExams: ["Sonali Bank IT Officer 2020", "BPSC Assistant Network Engineer 2022"]
  },
  {
    id: "q_net_007",
    subject: "Computer Network",
    topic: "Network Layer",
    question: "In BGP (Border Gateway Protocol), what type of routing algorithm and protocol category is employed?",
    options: [
      "Link State Interior Gateway Protocol",
      "Path Vector Exterior Gateway Protocol",
      "Distance Vector Interior Gateway Protocol",
      "Flooding Broadcast Protocol"
    ],
    correctAnswer: "Path Vector Exterior Gateway Protocol",
    explanation: "BGP is the de facto Path Vector exterior gateway protocol of the Internet that makes routing decisions based on paths, network policies, and rule-sets represented by AS (Autonomous System) path attributes.",
    difficulty: "Medium",
    tags: ["BGP", "Routing", "Internet Architecture"],
    source: "Kurose & Ross",
    pastExams: ["Bangladesh Bank AD ICT 2023"]
  },
  {
    id: "q_net_008",
    subject: "Computer Network",
    topic: "Data Link Layer",
    question: "What protocol is used by network switches to prevent bridging loops and broadcast storms in Ethernet Local Area Networks?",
    options: [
      "Address Resolution Protocol (ARP)",
      "Spanning Tree Protocol (STP - IEEE 802.1D)",
      "Dynamic Host Configuration Protocol (DHCP)",
      "Border Gateway Protocol (BGP)"
    ],
    correctAnswer: "Spanning Tree Protocol (STP - IEEE 802.1D)",
    explanation: "Spanning Tree Protocol (STP - IEEE 802.1D) creates a spanning tree within a network of connected layer-2 bridges and switches to disable redundant loops while providing backup links.",
    difficulty: "Medium",
    tags: ["STP", "Ethernet", "Switching"],
    source: "Forouzan",
    pastExams: ["BPSC Assistant Network Engineer 2023"]
  },

  // DBMS
  {
    id: "q_db_006",
    subject: "DBMS",
    topic: "SQL & Relational Algebra",
    question: "Which relational algebra operation returns tuples that are present in relation R but NOT present in relation S?",
    options: ["Cartesian Product (R x S)", "Intersection (R ∩ S)", "Set Difference (R - S)", "Natural Join (R ⋈ S)"],
    correctAnswer: "Set Difference (R - S)",
    explanation: "Set Difference (R - S) returns all tuples that belong to R and do not belong to S. It requires both relations to be union-compatible.",
    difficulty: "Easy",
    tags: ["Relational Algebra", "Set Difference", "DBMS"],
    source: "Navathe DBMS",
    pastExams: ["Combined Banks IT Officer 2021", "BPSC Assistant Programmer 2020"]
  },
  {
    id: "q_db_007",
    subject: "DBMS",
    topic: "Transactions & ACID",
    question: "What isolation phenomenon occurs when Transaction A re-reads a range of rows and finds that Transaction B has inserted new rows satisfying the query criteria?",
    options: ["Dirty Read", "Non-Repeatable Read", "Phantom Read", "Lost Update"],
    correctAnswer: "Phantom Read",
    explanation: "A Phantom Read occurs when a transaction retrieves a set of rows satisfying a search condition, then a concurrent transaction inserts new rows matching that condition, so a subsequent read by the first transaction returns different rows.",
    difficulty: "Medium",
    tags: ["ACID", "Phantom Read", "Isolation Levels"],
    source: "SQL Standard ANSI/ISO",
    pastExams: ["Bangladesh Bank SO IT 2022"]
  },
  {
    id: "q_db_008",
    subject: "DBMS",
    topic: "NoSQL & Distributed DB",
    question: "In the CAP Theorem for distributed databases, which two attributes does MongoDB natively prioritize in standard replica set deployments?",
    options: [
      "Consistency and Availability (CA)",
      "Consistency and Partition Tolerance (CP)",
      "Availability and Partition Tolerance (AP)",
      "Atomicity and Performance (AP)"
    ],
    correctAnswer: "Consistency and Partition Tolerance (CP)",
    explanation: "Under standard single-master replication, MongoDB is classified as a CP system: in the event of a network partition, the primary will step down if it loses quorum, prioritizing strong consistency over availability.",
    difficulty: "Medium",
    tags: ["CAP Theorem", "NoSQL", "MongoDB"],
    source: "Distributed Systems Literature",
    pastExams: ["Bangladesh Bank AD ICT 2023"]
  },

  // Data Structures & Algorithms
  {
    id: "q_dsa_005",
    subject: "Data Structures & Algorithms",
    topic: "Graph Algorithms",
    question: "Which algorithm finds the Minimum Spanning Tree (MST) of an undirected edge-weighted graph by greedily adding the lowest-weight edge that does not form a cycle?",
    options: ["Prim's Algorithm", "Kruskal's Algorithm", "Bellman-Ford Algorithm", "Floyd-Warshall Algorithm"],
    correctAnswer: "Kruskal's Algorithm",
    explanation: "Kruskal's algorithm sorts all edges by weight and uses a Disjoint-Set Union (DSU / Union-Find) data structure to greedily add edges of minimum weight that do not create cycles.",
    difficulty: "Easy",
    tags: ["MST", "Kruskal", "Greedy"],
    source: "CLRS",
    pastExams: ["Combined 8 Banks IT 2021", "Sonali Bank IT 2022"]
  },
  {
    id: "q_dsa_006",
    subject: "Data Structures & Algorithms",
    topic: "Dynamic Programming",
    question: "What is the time complexity of solving the 0/1 Knapsack problem with N items and maximum weight capacity W using Dynamic Programming?",
    options: ["O(N log W)", "O(N * W)", "O(2^N)", "O(N^2)"],
    correctAnswer: "O(N * W)",
    explanation: "The standard dynamic programming table for 0/1 Knapsack has dimensions (N+1) x (W+1), requiring O(N * W) time and space (pseudo-polynomial time complexity).",
    difficulty: "Medium",
    tags: ["Dynamic Programming", "Knapsack", "Algorithms"],
    source: "CLRS",
    pastExams: ["Bangladesh Bank SO IT 2022", "BPSC Assistant Programmer 2021"]
  },
  {
    id: "q_dsa_007",
    subject: "Data Structures & Algorithms",
    topic: "Complexity Theory",
    question: "According to the Master Theorem, what is the asymptotic solution to the recurrence relation T(n) = 2T(n/2) + O(n)?",
    options: ["O(n)", "O(n log n)", "O(n^2)", "O(log n)"],
    correctAnswer: "O(n log n)",
    explanation: "Here a = 2, b = 2, and f(n) = O(n). Since log_b(a) = log_2(2) = 1, and f(n) = Θ(n^1), this falls under Case 2 of the Master Theorem, giving T(n) = Θ(n log n) (classic Merge Sort complexity).",
    difficulty: "Medium",
    tags: ["Master Theorem", "Recurrence", "Complexity"],
    source: "CLRS",
    pastExams: ["Bangladesh Bank AD ICT 2021", "BPSC Assistant Programmer 2023"]
  },

  // Software Engineering & OOP
  {
    id: "q_se_004",
    subject: "Software Engineering & OOP",
    topic: "Design Patterns",
    question: "Which structural design pattern acts as a wrapper that allows incompatible interfaces of two classes to work together seamlessly?",
    options: ["Adapter Pattern", "Singleton Pattern", "Prototype Pattern", "Facade Pattern"],
    correctAnswer: "Adapter Pattern",
    explanation: "The Adapter pattern converts the interface of a class into another interface clients expect, letting classes work together that could not otherwise because of incompatible interfaces.",
    difficulty: "Easy",
    tags: ["Design Patterns", "Adapter", "OOP"],
    source: "GoF",
    pastExams: ["Combined Banks IT Officer 2022"]
  },
  {
    id: "q_se_005",
    subject: "Software Engineering & OOP",
    topic: "Software Testing & CI/CD",
    question: "In software engineering, what is the key difference between Black-box testing and White-box testing?",
    options: [
      "Black-box testing examines internal code paths and logic, while White-box testing ignores code structure",
      "Black-box testing focuses on software functionality without looking at internal code implementation, while White-box testing examines code structure and internal logic",
      "Black-box testing is performed only by computers, while White-box testing is manual",
      "Black-box testing is conducted exclusively after deployment to production"
    ],
    correctAnswer: "Black-box testing focuses on software functionality without looking at internal code implementation, while White-box testing examines code structure and internal logic",
    explanation: "Black-box testing (functional testing) validates inputs against expected outputs without examining code internals. White-box testing (structural testing) validates internal control flow, branches, and code conditions.",
    difficulty: "Easy",
    tags: ["Software Testing", "QA", "Software Engineering"],
    source: "Pressman - Software Engineering",
    pastExams: ["BPSC Assistant Programmer 2022", "Sonali Bank IT 2023"]
  },

  // Web Tech & Cyber Security
  {
    id: "q_web_004",
    subject: "Web Tech & Cyber Security",
    topic: "Authentication & Authorization",
    question: "What are the three dot-separated components that compose a JSON Web Token (JWT)?",
    options: [
      "Salt, Ciphertext, Hash",
      "Header, Payload, Signature",
      "Username, Token, Timestamp",
      "Issuer, Audience, EncryptionKey"
    ],
    correctAnswer: "Header, Payload, Signature",
    explanation: "A JWT consists of three base64url-encoded parts separated by dots: Header (metadata and algorithm), Payload (claims/user data), and Signature (HMAC or RSA hash validating token integrity).",
    difficulty: "Easy",
    tags: ["JWT", "Authentication", "Web Security"],
    source: "RFC 7519",
    pastExams: ["Bangladesh Bank SO IT 2023", "BPSC Programmer 2024"]
  },
  {
    id: "q_web_005",
    subject: "Web Tech & Cyber Security",
    topic: "Network Security",
    question: "Which cryptographic protocol mechanism ensures that even if a server's long-term private key is compromised in the future, past recorded encrypted communications cannot be decrypted?",
    options: [
      "Public Key Pinning",
      "Perfect Forward Secrecy (PFS)",
      "Certificate Transparency",
      "HSTS (HTTP Strict Transport Security)"
    ],
    correctAnswer: "Perfect Forward Secrecy (PFS)",
    explanation: "Perfect Forward Secrecy (PFS), implemented using ephemeral Diffie-Hellman key exchanges (DHE/ECDHE), generates unique session keys per transaction so that compromising the server's private master key does not compromise past encrypted session traffic.",
    difficulty: "Hard",
    tags: ["Cryptography", "PFS", "TLS"],
    source: "RFC 8446 (TLS 1.3)",
    pastExams: ["Bangladesh Bank AD ICT 2023"]
  },

  // Computer Architecture
  {
    id: "q_arch_004",
    subject: "Computer Architecture",
    topic: "CPU Architecture",
    question: "What is the primary architectural difference between RISC (Reduced Instruction Set Computer) and CISC (Complex Instruction Set Computer)?",
    options: [
      "RISC uses variable-length instructions, while CISC uses strictly fixed-length 32-bit instructions",
      "RISC utilizes simple, uniform single-cycle instructions with a load/store architecture, whereas CISC provides rich multi-cycle instructions that can operate directly on memory",
      "RISC processors do not have internal registers",
      "CISC architectures cannot run operating systems"
    ],
    correctAnswer: "RISC utilizes simple, uniform single-cycle instructions with a load/store architecture, whereas CISC provides rich multi-cycle instructions that can operate directly on memory",
    explanation: "RISC (ARM, RISC-V, MIPS) emphasizes simple, single-cycle fixed instructions and register-to-register operations. CISC (x86) emphasizes instruction density with complex instructions executing multi-step memory operations directly.",
    difficulty: "Medium",
    tags: ["RISC", "CISC", "Microprocessors"],
    source: "Patterson & Hennessy",
    pastExams: ["BPSC Assistant Maintenance Engineer 2022", "Bangladesh Bank SO IT 2022"]
  },
  {
    id: "q_arch_005",
    subject: "Computer Architecture",
    topic: "Parallel Processing",
    question: "According to Amdahl's Law, if 75% of a program's execution time can be parallelized, what is the theoretical maximum speedup achievable with an infinite number of parallel processors?",
    options: ["2x", "4x", "8x", "Infinite speedup"],
    correctAnswer: "4x",
    explanation: "Amdahl's law states: Speedup = 1 / ((1 - P) + (P / N)). As N -> ∞, Speedup = 1 / (1 - P). Here P = 0.75, so 1 - P = 0.25 (strictly serial portion). Speedup = 1 / 0.25 = 4x.",
    difficulty: "Hard",
    tags: ["Amdahl's Law", "Parallel Processing", "Computer Architecture"],
    source: "Patterson & Hennessy",
    pastExams: ["Bangladesh Bank AD ICT 2022"]
  }
];

async function seed() {
  require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
  require("dotenv").config({ path: path.resolve(process.cwd(), ".env") });
  const uri = process.env.MONGODB_URI;
  if (!uri || uri.includes("<password>") || uri.includes("<db_password>")) {
    console.error("Error: Valid MONGODB_URI is not set in backend/.env");
    process.exit(1);
  }
  console.log("Connecting to MongoDB Atlas...");
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db("itprepbd");
  const qCol = db.collection("questions");

  console.log(`Inserting ${BATCH_2.length} Batch 2 questions...`);
  for (const q of BATCH_2) {
    await qCol.updateOne({ id: q.id }, { $set: q }, { upsert: true });
  }

  const total = await qCol.countDocuments();
  console.log(`Success! Total questions now in MongoDB Atlas: ${total}`);

  // Sync to local data/itprepbd.json
  const localDbPath = path.resolve("./data/itprepbd.json");
  if (fs.existsSync(localDbPath)) {
    const data = JSON.parse(fs.readFileSync(localDbPath, "utf8"));
    const existingIds = new Set((data.questions || []).map((x) => x.id));
    for (const q of BATCH_2) {
      if (!existingIds.has(q.id)) {
        data.questions.push(q);
      }
    }
    fs.writeFileSync(localDbPath, JSON.stringify(data, null, 2), "utf8");
    console.log(`Synced to local file, total questions: ${data.questions.length}`);
  }

  await client.close();
}

seed().catch(console.error);
