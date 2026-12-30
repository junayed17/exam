const { MongoClient } = require("mongodb");
const fs = require("fs");
const path = require("path");

const NEW_QUESTIONS = [
  // 1. Bangladesh ICT & Banking Affairs
  {
    id: "q_bb_001",
    subject: "Bangladesh ICT & IT Affairs",
    topic: "Banking Technology & Standards",
    question: "Under Bangladesh Bank guidelines, which platform handles instant real-time interbank fund transfers across banks and MFS (bKash/Nagad) 24/7?",
    options: [
      "BACPS (Bangladesh Automated Cheque Processing System)",
      "NPSB (National Payment Switch Bangladesh)",
      "BEFTN (Bangladesh Electronic Funds Transfer Network)",
      "RTGS (Real Time Gross Settlement)"
    ],
    correctAnswer: "NPSB (National Payment Switch Bangladesh)",
    explanation: "NPSB (National Payment Switch Bangladesh) operated by Bangladesh Bank enables 24/7 instant interbank electronic fund transfers, ATM transactions, POS, and MFS interoperability in Bangladesh.",
    difficulty: "Medium",
    tags: ["Bangladesh Bank", "Banking Tech", "NPSB"],
    source: "Bangladesh Bank Guidelines",
    pastExams: ["Bangladesh Bank SO IT 2023", "Combined Banks IT Officer 2022"]
  },
  {
    id: "q_bb_002",
    subject: "Bangladesh ICT & IT Affairs",
    topic: "Banking Technology & Standards",
    question: "Which SWIFT message type is used for single customer credit transfers in international and domestic treasury banking?",
    options: ["MT103", "MT202", "MT700", "MT940"],
    correctAnswer: "MT103",
    explanation: "MT103 is the standard SWIFT message format used specifically for single customer credit transfers. MT202 is used for financial institution transfers, MT700 for documentary credits (LC), and MT940 for end-of-day bank statements.",
    difficulty: "Medium",
    tags: ["SWIFT", "Banking IT", "Central Bank"],
    source: "SWIFT Standards",
    pastExams: ["Bangladesh Bank AD ICT 2022", "Sonali Bank IT Officer 2021"]
  },
  {
    id: "q_bb_003",
    subject: "Bangladesh ICT & IT Affairs",
    topic: "Cybersecurity & Regulations",
    question: "Under the Cyber Security Act 2023 in Bangladesh, what are critical computer systems of banks and key infrastructure designated as?",
    options: [
      "Protected Digital Entities (PDE)",
      "Critical Information Infrastructure (CII)",
      "National Security Database (NSD)",
      "Guarded Cyber Nodes (GCN)"
    ],
    correctAnswer: "Critical Information Infrastructure (CII)",
    explanation: "Under the Bangladesh Cyber Security Act 2023, essential technological infrastructures whose disruption would harm public safety, economy, or national security are declared as Critical Information Infrastructure (CII).",
    difficulty: "Easy",
    tags: ["Cyber Law", "Bangladesh Bank", "CII"],
    source: "Bangladesh Cyber Security Act 2023",
    pastExams: ["BPSC Assistant Programmer 2024", "Bangladesh Bank SO IT 2024"]
  },
  {
    id: "q_bb_004",
    subject: "Bangladesh ICT & IT Affairs",
    topic: "Banking Technology & Standards",
    question: "What is the global ISO standard that financial institutions and Bangladesh Bank RTGS are adopting to replace legacy SWIFT MT formats?",
    options: ["ISO 27001", "ISO 20022", "ISO 9001", "ISO 8583"],
    correctAnswer: "ISO 20022",
    explanation: "ISO 20022 is the universal financial industry messaging standard utilizing rich XML format, replacing older SWIFT MT message formats worldwide including modern RTGS implementations.",
    difficulty: "Medium",
    tags: ["ISO 20022", "RTGS", "Bangladesh Bank"],
    source: "Payment Systems Department, Bangladesh Bank",
    pastExams: ["Bangladesh Bank SO IT 2023"]
  },

  // 2. Computer Network
  {
    id: "q_net_001",
    subject: "Computer Network",
    topic: "IP Addressing & Subnetting",
    question: "How many usable host IP addresses are available in a subnet with CIDR prefix /28?",
    options: ["14", "16", "30", "12"],
    correctAnswer: "14",
    explanation: "A /28 subnet has 32 - 28 = 4 host bits. Total IP addresses = 2^4 = 16. Usable host IPs = 2^4 - 2 (subtracting network address and broadcast address) = 14.",
    difficulty: "Medium",
    tags: ["Subnetting", "CIDR", "Networking"],
    source: "Kurose & Ross",
    pastExams: ["Bangladesh Bank AD ICT 2021", "Combined 8 Banks IT 2023"]
  },
  {
    id: "q_net_002",
    subject: "Computer Network",
    topic: "Routing Protocols",
    question: "Which routing protocol uses the Dijkstra algorithm to calculate the shortest path to each node?",
    options: ["RIP", "BGP", "OSPF", "EGP"],
    correctAnswer: "OSPF",
    explanation: "OSPF (Open Shortest Path First) is an interior gateway Link-State routing protocol that runs Dijkstra's Shortest Path First (SPF) algorithm on its complete topological link-state database.",
    difficulty: "Easy",
    tags: ["OSPF", "Routing", "Dijkstra"],
    source: "Tanenbaum",
    pastExams: ["BPSC Network Engineer 2022", "Bangladesh Bank SO IT 2022"]
  },
  {
    id: "q_net_003",
    subject: "Computer Network",
    topic: "Transport Layer",
    question: "In TCP 3-way handshake connection establishment, what flags are set by the server in its response packet to the client?",
    options: ["SYN only", "ACK only", "SYN and ACK", "RST and ACK"],
    correctAnswer: "SYN and ACK",
    explanation: "During the 3-way handshake: Client sends SYN -> Server responds with SYN + ACK -> Client sends ACK. Thus, the server packet has both SYN and ACK flags set.",
    difficulty: "Easy",
    tags: ["TCP", "Handshake", "Transport Layer"],
    source: "RFC 793",
    pastExams: ["Combined Banks Senior Officer IT 2020", "Sonali Bank IT 2023"]
  },
  {
    id: "q_net_004",
    subject: "Computer Network",
    topic: "Network Layer",
    question: "What is the primary mechanism used by Distance Vector routing protocols to resolve the count-to-infinity problem?",
    options: [
      "Three-way handshake",
      "Split Horizon with Poison Reverse",
      "Sliding Window Flow Control",
      "Hop-by-hop encapsulation"
    ],
    correctAnswer: "Split Horizon with Poison Reverse",
    explanation: "Split Horizon prevents a router from advertising a route back along the interface through which it was learned. Poison Reverse explicitly sets the metric of the reverse route to infinity (16 in RIP).",
    difficulty: "Medium",
    tags: ["Distance Vector", "RIP", "Poison Reverse"],
    source: "Forouzan",
    pastExams: ["BPSC Assistant Programmer 2021"]
  },
  {
    id: "q_net_005",
    subject: "Computer Network",
    topic: "Application Layer",
    question: "Which DNS record type maps an IPv6 address to a domain name?",
    options: ["A Record", "AAAA Record", "CNAME Record", "PTR Record"],
    correctAnswer: "AAAA Record",
    explanation: "An A record maps a hostname to a 32-bit IPv4 address, while an AAAA (quad-A) record maps a hostname to a 128-bit IPv6 address.",
    difficulty: "Easy",
    tags: ["DNS", "IPv6", "Networking"],
    source: "RFC 3596",
    pastExams: ["Janata Bank IT Officer 2022"]
  },

  // 3. DBMS
  {
    id: "q_db_001",
    subject: "DBMS",
    topic: "Transactions & ACID",
    question: "Which property of ACID guarantees that database transactions are executed in a way that concurrent executions yield the same state as serial executions?",
    options: ["Atomicity", "Consistency", "Isolation", "Durability"],
    correctAnswer: "Isolation",
    explanation: "Isolation ensures that concurrent execution of transactions results in a system state that would be obtained if transactions were executed serially (one after another).",
    difficulty: "Easy",
    tags: ["ACID", "Transactions", "Concurrency"],
    source: "Silberschatz Database Concepts",
    pastExams: ["Bangladesh Bank SO IT 2021", "Agrani Bank IT 2023"]
  },
  {
    id: "q_db_002",
    subject: "DBMS",
    topic: "Indexing & Query Optimization",
    question: "Why do modern relational database management systems preferentially utilize B+ Trees instead of standard B-Trees for disk-based table indexes?",
    options: [
      "B+ Trees have fewer levels and shallower height",
      "All record pointers are located exclusively in leaf nodes linked sequentially, facilitating rapid range scans",
      "B+ Trees consume significantly less disk memory than binary trees",
      "B+ Trees eliminate the need for write locks during inserts"
    ],
    correctAnswer: "All record pointers are located exclusively in leaf nodes linked sequentially, facilitating rapid range scans",
    explanation: "In a B+ Tree, non-leaf nodes store only search keys (allowing higher branch factor and shallower tree), while all actual data/pointers reside in leaf nodes, which are linked together in a doubly-linked list for fast sequential range queries.",
    difficulty: "Hard",
    tags: ["B+ Tree", "Indexing", "Query Optimization"],
    source: "Ramakrishnan & Gehrke",
    pastExams: ["Bangladesh Bank AD ICT 2023", "BPSC Senior Programmer 2023"]
  },
  {
    id: "q_db_003",
    subject: "DBMS",
    topic: "Normalization",
    question: "A relation schema R is in Boyce-Codd Normal Form (BCNF) if and only if for every non-trivial functional dependency X -> Y:",
    options: [
      "Y is a subset of X",
      "X is a superkey of R",
      "Y is a prime attribute",
      "Both X and Y are candidate keys"
    ],
    correctAnswer: "X is a superkey of R",
    explanation: "A relation is in BCNF if for every non-trivial functional dependency X -> Y, X is a superkey of R. Unlike 3NF, BCNF does not allow the exception where Y is a prime attribute.",
    difficulty: "Medium",
    tags: ["BCNF", "Normalization", "Functional Dependency"],
    source: "Navathe DBMS",
    pastExams: ["Combined 8 Banks IT 2022", "BPSC Assistant Programmer 2020"]
  },
  {
    id: "q_db_004",
    subject: "DBMS",
    topic: "Concurrency Control",
    question: "In Two-Phase Locking (2PL), what characterizes the 'Shrinking Phase'?",
    options: [
      "The transaction acquires new locks and releases old locks simultaneously",
      "The transaction releases locks and cannot acquire any new locks",
      "The transaction rolls back its modifications to reduce log size",
      "The transaction only converts read locks into write locks"
    ],
    correctAnswer: "The transaction releases locks and cannot acquire any new locks",
    explanation: "In standard 2PL: Growing Phase (locks may be acquired, no locks released) -> Shrinking Phase (locks may be released, but no new locks can be acquired). This guarantees conflict serializability.",
    difficulty: "Medium",
    tags: ["2PL", "Concurrency", "Locking"],
    source: "Silberschatz Database Concepts",
    pastExams: ["Bangladesh Bank SO IT 2023"]
  },
  {
    id: "q_db_005",
    subject: "DBMS",
    topic: "SQL & Relational Algebra",
    question: "In SQL, what is the key difference between RANK() and DENSE_RANK() window functions when encountering identical values?",
    options: [
      "RANK() leaves gaps in ranking numbers after duplicate ties, whereas DENSE_RANK() does not leave any gaps",
      "DENSE_RANK() sorts descending while RANK() sorts ascending",
      "RANK() operates only on numeric columns",
      "DENSE_RANK() requires an aggregate GROUP BY clause"
    ],
    correctAnswer: "RANK() leaves gaps in ranking numbers after duplicate ties, whereas DENSE_RANK() does not leave any gaps",
    explanation: "If two rows tie for 1st place: RANK() gives 1, 1, 3 (skips 2), whereas DENSE_RANK() gives 1, 1, 2 (no gap).",
    difficulty: "Medium",
    tags: ["SQL", "Window Functions", "Analytics"],
    source: "PostgreSQL & SQL Standards",
    pastExams: ["Combined Banks IT Officer 2023"]
  },

  // 4. Operating System
  {
    id: "q_os_001",
    subject: "Operating System",
    topic: "Deadlock",
    question: "Which algorithm is utilized in operating systems for Deadlock Avoidance by determining if resource allocation maintains a 'Safe State'?",
    options: [
      "Round Robin Algorithm",
      "Banker's Algorithm",
      "Peterson's Algorithm",
      "Kruskal's Algorithm"
    ],
    correctAnswer: "Banker's Algorithm",
    explanation: "Dijkstra's Banker's Algorithm is a deadlock avoidance algorithm that simulates the allocation of predetermined maximum possible amounts of all resources, and then makes an 's-state' check to test for possible activities, before deciding whether allocation should be allowed.",
    difficulty: "Medium",
    tags: ["Deadlock", "Banker's Algorithm", "OS"],
    source: "Silberschatz Operating System Concepts",
    pastExams: ["Bangladesh Bank SO IT 2022", "BPSC Assistant Programmer 2023"]
  },
  {
    id: "q_os_002",
    subject: "Operating System",
    topic: "Memory Management",
    question: "What is 'Thrashing' in an operating system virtual memory environment?",
    options: [
      "A condition where the CPU runs at 100% capacity performing arithmetic computations",
      "A state where the system spends more time servicing page faults and paging than executing actual user processes",
      "Physical failure of the hard disk drive read/write actuator heads",
      "Excessive network packet loss due to buffer overflow"
    ],
    correctAnswer: "A state where the system spends more time servicing page faults and paging than executing actual user processes",
    explanation: "Thrashing occurs when the total working sets of active processes exceed available physical RAM frames, causing continuous page faults and disk swapping with CPU utilization plunging near zero.",
    difficulty: "Easy",
    tags: ["Virtual Memory", "Thrashing", "Paging"],
    source: "Silberschatz Operating System Concepts",
    pastExams: ["Combined Banks IT Officer 2021", "Sonali Bank IT 2022"]
  },
  {
    id: "q_os_003",
    subject: "Operating System",
    topic: "Process Synchronization",
    question: "In classical process synchronization, what is 'Priority Inversion' and how is it commonly resolved?",
    options: [
      "High priority process starving low priority process; resolved by Round Robin",
      "Low priority process holding a resource needed by high priority process; resolved by Priority Inheritance",
      "Processes flipping priority randomly; resolved by Spinlocks",
      "Kernel thread preempting user thread; resolved by Context Switching"
    ],
    correctAnswer: "Low priority process holding a resource needed by high priority process; resolved by Priority Inheritance",
    explanation: "Priority Inversion happens when a medium priority process preempts a low priority process that holds a lock needed by a high priority process. Priority Inheritance temporarily boosts the low priority process to the high priority level until it releases the shared lock.",
    difficulty: "Hard",
    tags: ["Synchronization", "Priority Inversion", "Real-Time OS"],
    source: "Tanenbaum Modern Operating Systems",
    pastExams: ["Bangladesh Bank AD ICT 2022", "BPSC System Analyst 2024"]
  },
  {
    id: "q_os_004",
    subject: "Operating System",
    topic: "CPU Scheduling",
    question: "What metric is minimized by the Shortest Job First (SJF) scheduling algorithm across all process workloads?",
    options: [
      "Maximum Response Time",
      "Average Waiting Time",
      "Context Switch Overhead",
      "Throughput Jitter"
    ],
    correctAnswer: "Average Waiting Time",
    explanation: "SJF is provably optimal in terms of minimizing the average waiting time for a given set of processes, because moving a short process before a long process decreases the waiting time of the short process more than it increases the waiting time of the long process.",
    difficulty: "Easy",
    tags: ["CPU Scheduling", "SJF", "Waiting Time"],
    source: "Silberschatz Operating System Concepts",
    pastExams: ["Sonali Bank Senior Officer IT 2021"]
  },
  {
    id: "q_os_005",
    subject: "Operating System",
    topic: "Process Management",
    question: "What is a 'Zombie Process' in UNIX/Linux systems?",
    options: [
      "A process that has been hijacked by malicious code",
      "A process that has terminated execution, but its exit status has not yet been read by its parent via wait()",
      "A daemon process that has no controlling terminal",
      "A process running with infinite CPU loop"
    ],
    correctAnswer: "A process that has terminated execution, but its exit status has not yet been read by its parent via wait()",
    explanation: "A zombie process (or defunct process) is a process that has completed execution via exit(), but still has an entry in the process table because its parent process has not yet read its exit status through wait() or waitpid().",
    difficulty: "Medium",
    tags: ["Linux", "Processes", "Zombie Process"],
    source: "Love - Linux Kernel Development",
    pastExams: ["BPSC Assistant Programmer 2022", "Bangladesh Bank SO IT 2023"]
  },

  // 5. Data Structures & Algorithms
  {
    id: "q_dsa_001",
    subject: "Data Structures & Algorithms",
    topic: "Graph Algorithms",
    question: "What is the time complexity of Dijkstra's algorithm for finding single-source shortest paths on a graph with V vertices and E edges when implemented using a binary min-heap priority queue?",
    options: [
      "O(V^2)",
      "O((V + E) log V)",
      "O(V * E)",
      "O(E log E + V^2)"
    ],
    correctAnswer: "O((V + E) log V)",
    explanation: "With a binary min-heap, inserting and decreasing key operations take O(log V) time. Each vertex is extracted once (V log V) and each edge is relaxed at most once (E log V), leading to O((V + E) log V).",
    difficulty: "Hard",
    tags: ["Dijkstra", "Graphs", "Time Complexity"],
    source: "CLRS Introduction to Algorithms",
    pastExams: ["Bangladesh Bank AD ICT 2023", "BPSC Assistant Programmer 2021"]
  },
  {
    id: "q_dsa_002",
    subject: "Data Structures & Algorithms",
    topic: "Trees",
    question: "In an AVL tree, what rotation is required when a node is inserted into the right subtree of the left child of a node, causing balance factor to become +2?",
    options: [
      "Single Left Rotation (LL)",
      "Single Right Rotation (RR)",
      "Left-Right Double Rotation (LR)",
      "Right-Left Double Rotation (RL)"
    ],
    correctAnswer: "Left-Right Double Rotation (LR)",
    explanation: "When an insertion occurs in the Right child of the Left subtree, it causes an LR imbalance. Restoring AVL balance requires a Left rotation on the child followed by a Right rotation on the parent (LR rotation).",
    difficulty: "Medium",
    tags: ["AVL Tree", "Rotations", "Data Structures"],
    source: "CLRS Introduction to Algorithms",
    pastExams: ["Combined Banks IT Officer 2022"]
  },
  {
    id: "q_dsa_003",
    subject: "Data Structures & Algorithms",
    topic: "Hashing",
    question: "What is the primary drawback of Linear Probing in open-addressing hash collision resolution?",
    options: [
      "High probability of hash table deadlock",
      "Primary Clustering, where occupied slots build up long contiguous runs",
      "Inability to support key deletion operations",
      "Excessive memory pointer overhead"
    ],
    correctAnswer: "Primary Clustering, where occupied slots build up long contiguous runs",
    explanation: "Linear probing suffers from primary clustering: when multiple keys hash close to each other, they form contiguous blocks of filled slots, which dramatically increases average search and insertion time.",
    difficulty: "Medium",
    tags: ["Hashing", "Linear Probing", "Clustering"],
    source: "Sedgewick Algorithms",
    pastExams: ["Sonali & Janata Bank IT 2021"]
  },
  {
    id: "q_dsa_004",
    subject: "Data Structures & Algorithms",
    topic: "Sorting Algorithms",
    question: "Which of the following sorting algorithms is inherently stable and runs in worst-case O(n log n) time?",
    options: ["Quick Sort", "Heap Sort", "Merge Sort", "Selection Sort"],
    correctAnswer: "Merge Sort",
    explanation: "Merge Sort has guaranteed worst-case time complexity of O(n log n) and maintains relative order of duplicate elements (stable). Quick Sort is O(n^2) worst case, Heap Sort is not stable.",
    difficulty: "Easy",
    tags: ["Sorting", "Merge Sort", "Stability"],
    source: "CLRS",
    pastExams: ["BPSC Assistant Programmer 2020", "Bangladesh Bank SO IT 2021"]
  },

  // 6. Software Engineering & OOP
  {
    id: "q_se_001",
    subject: "Software Engineering & OOP",
    topic: "Design Patterns",
    question: "Which Gang of Four (GoF) design pattern defines a one-to-many dependency between objects so that when one object changes state, all its dependents are notified and updated automatically?",
    options: ["Factory Pattern", "Observer Pattern", "Adapter Pattern", "Singleton Pattern"],
    correctAnswer: "Observer Pattern",
    explanation: "The Observer pattern provides a publish-subscribe mechanism where an observable subject notifies its registered observer objects automatically upon state changes (used in event handlers, reactive systems, and message queues).",
    difficulty: "Easy",
    tags: ["Design Patterns", "GoF", "Observer"],
    source: "Gang of Four Design Patterns",
    pastExams: ["Bangladesh Bank SO IT 2023", "Combined Banks IT 2023"]
  },
  {
    id: "q_se_002",
    subject: "Software Engineering & OOP",
    topic: "SOLID Principles",
    question: "The Liskov Substitution Principle (LSP) in SOLID design dictates that:",
    options: [
      "A class should only have one single reason to change",
      "Subtypes must be substitutable for their base types without altering the correctness of the program",
      "High-level modules should not depend on low-level modules",
      "Clients should not be forced to depend upon interfaces they do not use"
    ],
    correctAnswer: "Subtypes must be substitutable for their base types without altering the correctness of the program",
    explanation: "Formulated by Barbara Liskov, LSP states: If S is a subtype of T, then objects of type T may be replaced with objects of type S without altering any of the desirable properties of the program.",
    difficulty: "Medium",
    tags: ["SOLID", "LSP", "OOP"],
    source: "Robert C. Martin - Clean Architecture",
    pastExams: ["Bangladesh Bank AD ICT 2022", "BPSC Assistant Programmer 2023"]
  },
  {
    id: "q_se_003",
    subject: "Software Engineering & OOP",
    topic: "Software Architecture",
    question: "In distributed microservices architecture, what is the role of the Circuit Breaker pattern?",
    options: [
      "To automatically balance load across database read replicas",
      "To prevent an application from repeatedly attempting to execute an operation that is likely to fail, averting cascading failures",
      "To encrypt inter-service communication over mTLS",
      "To compress network JSON payloads"
    ],
    correctAnswer: "To prevent an application from repeatedly attempting to execute an operation that is likely to fail, averting cascading failures",
    explanation: "The Circuit Breaker pattern (Closed -> Open -> Half-Open) detects failures and encapsulates the logic of preventing an operation from constantly repeating during maintenance or outages, protecting distributed services from cascading breakdown.",
    difficulty: "Medium",
    tags: ["Microservices", "Circuit Breaker", "Resilience"],
    source: "Martin Fowler Microservices",
    pastExams: ["Bangladesh Bank Senior Officer IT 2024"]
  },

  // 7. Web Tech & Cyber Security
  {
    id: "q_web_001",
    subject: "Web Tech & Cyber Security",
    topic: "Web Security",
    question: "How does setting the cookie attribute 'SameSite=Strict' defend against Cross-Site Request Forgery (CSRF) attacks?",
    options: [
      "It encrypts the cookie using AES-256 before transmission",
      "It instructs the browser to never send the cookie in cross-site browsing contexts (like third-party link navigations or form submissions)",
      "It restricts cookies to HTTPS connections only",
      "It prevents JavaScript from accessing the cookie via document.cookie"
    ],
    correctAnswer: "It instructs the browser to never send the cookie in cross-site browsing contexts (like third-party link navigations or form submissions)",
    explanation: "SameSite=Strict prevents the browser from sending the cookie along with cross-site requests, completely blocking CSRF attacks originating from malicious external websites.",
    difficulty: "Medium",
    tags: ["CSRF", "Security", "Cookies"],
    source: "OWASP Web Security",
    pastExams: ["Bangladesh Bank SO IT 2023", "BPSC Network Engineer 2023"]
  },
  {
    id: "q_web_002",
    subject: "Web Tech & Cyber Security",
    topic: "Cryptography",
    question: "Which cryptographic algorithm relies on the computational difficulty of finding discrete logarithms in elliptic curve groups?",
    options: ["RSA", "ECDSA", "DES", "MD5"],
    correctAnswer: "ECDSA",
    explanation: "ECDSA (Elliptic Curve Digital Signature Algorithm) is based on the elliptic curve discrete logarithm problem (ECDLP), offering equivalent security to RSA with significantly smaller key sizes and faster computation.",
    difficulty: "Hard",
    tags: ["Cryptography", "ECDSA", "Security"],
    source: "Stallings Cryptography and Network Security",
    pastExams: ["Bangladesh Bank AD ICT 2023"]
  },
  {
    id: "q_web_003",
    subject: "Web Tech & Cyber Security",
    topic: "Web Security",
    question: "What is the most secure and definitive technique to protect web applications against SQL Injection vulnerabilities?",
    options: [
      "Client-side regex validation on input forms",
      "Parameterized queries (Prepared Statements) with bind variables",
      "Storing SQL statements inside XML configuration files",
      "Escaping single quotes using blacklisted character filters"
    ],
    correctAnswer: "Parameterized queries (Prepared Statements) with bind variables",
    explanation: "Parameterized queries ensure that user input is always treated as literal parameters rather than executable SQL commands by the query parser, fundamentally neutralizing SQL injection attacks.",
    difficulty: "Easy",
    tags: ["SQL Injection", "OWASP", "Web Security"],
    source: "OWASP Top 10",
    pastExams: ["Combined Banks IT Officer 2021", "Sonali Bank IT 2022"]
  },

  // 8. Computer Architecture
  {
    id: "q_arch_001",
    subject: "Computer Architecture",
    topic: "Pipelining & Hazards",
    question: "In CPU instruction pipelining, what type of hazard occurs when an instruction depends on the result of a previous instruction that is still in the pipeline?",
    options: [
      "Structural Hazard",
      "Data Hazard (Read After Write - RAW)",
      "Control Hazard",
      "Interrupt Hazard"
    ],
    correctAnswer: "Data Hazard (Read After Write - RAW)",
    explanation: "A Data Hazard (specifically RAW or true data dependency) occurs when an instruction needs data produced by a preceding instruction before that data has been written back to the register file.",
    difficulty: "Medium",
    tags: ["Pipelining", "Hazards", "Computer Architecture"],
    source: "Patterson & Hennessy - Computer Organization",
    pastExams: ["Bangladesh Bank SO IT 2022", "BPSC Assistant Maintenance Engineer 2021"]
  },
  {
    id: "q_arch_002",
    subject: "Computer Architecture",
    topic: "Memory Hierarchy",
    question: "What cache write policy updates both the cache block and the underlying main memory immediately on every write hit?",
    options: ["Write-Back", "Write-Through", "Write-Allocate", "No-Write Allocate"],
    correctAnswer: "Write-Through",
    explanation: "In a Write-Through cache, every write to the cache is simultaneously propagated to main memory, keeping cache and main memory completely consistent at the cost of higher memory bus traffic.",
    difficulty: "Easy",
    tags: ["Cache Memory", "Memory Hierarchy", "Write-Through"],
    source: "Stallings Computer Organization",
    pastExams: ["Combined Banks IT Officer 2020", "Janata Bank IT 2023"]
  },
  {
    id: "q_arch_003",
    subject: "Computer Architecture",
    topic: "Bus & I/O Systems",
    question: "What mechanism allows high-speed I/O devices (like network cards and NVMe disks) to transfer data directly to and from main memory without continuous CPU intervention?",
    options: [
      "Programmed I/O",
      "Interrupt-Driven I/O",
      "Direct Memory Access (DMA)",
      "Polling"
    ],
    correctAnswer: "Direct Memory Access (DMA)",
    explanation: "Direct Memory Access (DMA) allows hardware subsystems to access main system memory independently of the central processing unit (CPU), dramatically increasing data throughput.",
    difficulty: "Easy",
    tags: ["DMA", "I/O", "Hardware"],
    source: "Mano - Computer System Architecture",
    pastExams: ["BPSC Assistant Maintenance Engineer 2023", "Bangladesh Bank SO IT 2021"]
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

  console.log(`Inserting ${NEW_QUESTIONS.length} new IT exam questions into MongoDB Atlas questions collection...`);
  let inserted = 0;
  for (const q of NEW_QUESTIONS) {
    const res = await qCol.updateOne(
      { id: q.id },
      { $set: q },
      { upsert: true }
    );
    if (res.upsertedCount > 0 || res.modifiedCount > 0) {
      inserted++;
    }
  }

  const total = await qCol.countDocuments();
  console.log(`Success! Total questions in MongoDB Atlas: ${total}`);

  // Also sync to local data/itprepbd.json
  const localDbPath = path.resolve("./data/itprepbd.json");
  if (fs.existsSync(localDbPath)) {
    const data = JSON.parse(fs.readFileSync(localDbPath, "utf8"));
    const existingIds = new Set((data.questions || []).map((x) => x.id));
    for (const q of NEW_QUESTIONS) {
      if (!existingIds.has(q.id)) {
        data.questions.push(q);
      }
    }
    fs.writeFileSync(localDbPath, JSON.stringify(data, null, 2), "utf8");
    console.log(`Synced to local file ${localDbPath}, total local questions: ${data.questions.length}`);
  }

  await client.close();
}

seed().catch((err) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});
