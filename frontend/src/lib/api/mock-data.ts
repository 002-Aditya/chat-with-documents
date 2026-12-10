import type {
  User,
  Document,
  Chat,
  Citation,
} from "@/types";

export const mockUser: User = {
  id: "usr_1",
  name: "Alex Johnson",
  email: "alex@acme.com",
  createdAt: "2026-10-01T08:00:00Z",
};

export const mockDocuments: Document[] = [
  {
    id: "doc_1",
    name: "Employee Handbook 2026",
    fileName: "employee-handbook-2026.pdf",
    category: "employee",
    status: "ready",
    pages: 48,
    version: 2,
    summary:
      "Comprehensive guide covering company policies, benefits, PTO, code of conduct, remote work guidelines, and performance review processes.",
    suggestedQuestions: [
      "What is the PTO policy for full-time employees?",
      "How does the performance review process work?",
      "What are the remote work guidelines?",
    ],
    versions: [
      {
        id: "ver_1a",
        version: 1,
        fileName: "employee-handbook-2025.pdf",
        pages: 42,
        uploadedAt: "2025-11-15T10:00:00Z",
        isActive: false,
      },
      {
        id: "ver_1b",
        version: 2,
        fileName: "employee-handbook-2026.pdf",
        pages: 48,
        uploadedAt: "2026-09-01T09:00:00Z",
        isActive: true,
      },
    ],
    uploadedAt: "2026-09-01T09:00:00Z",
    updatedAt: "2026-09-01T09:00:00Z",
  },
  {
    id: "doc_2",
    name: "Inventory Management Policy",
    fileName: "inventory-policy.pdf",
    category: "inventory",
    status: "ready",
    pages: 24,
    version: 1,
    summary:
      "Standard operating procedures for warehouse inventory tracking, cycle counts, reorder points, and supplier coordination.",
    suggestedQuestions: [
      "What are the reorder point thresholds?",
      "How often should cycle counts be performed?",
      "What is the process for damaged goods?",
    ],
    versions: [
      {
        id: "ver_2a",
        version: 1,
        fileName: "inventory-policy.pdf",
        pages: 24,
        uploadedAt: "2026-08-15T14:00:00Z",
        isActive: true,
      },
    ],
    uploadedAt: "2026-08-15T14:00:00Z",
    updatedAt: "2026-08-15T14:00:00Z",
  },
  {
    id: "doc_3",
    name: "IT Security Policy",
    fileName: "it-security-policy.pdf",
    category: "policy",
    status: "ready",
    pages: 36,
    version: 1,
    summary:
      "Information security standards including password requirements, VPN usage, data classification, incident response, and BYOD policies.",
    suggestedQuestions: [
      "What are the password requirements?",
      "How should security incidents be reported?",
      "What is the BYOD policy?",
    ],
    versions: [
      {
        id: "ver_3a",
        version: 1,
        fileName: "it-security-policy.pdf",
        pages: 36,
        uploadedAt: "2026-07-20T11:00:00Z",
        isActive: true,
      },
    ],
    uploadedAt: "2026-07-20T11:00:00Z",
    updatedAt: "2026-07-20T11:00:00Z",
  },
  {
    id: "doc_4",
    name: "Q3 Financial Report",
    fileName: "q3-financial-report.pdf",
    category: "finance",
    status: "processing",
    pages: 15,
    version: 1,
    versions: [
      {
        id: "ver_4a",
        version: 1,
        fileName: "q3-financial-report.pdf",
        pages: 15,
        uploadedAt: "2026-12-09T16:00:00Z",
        isActive: true,
      },
    ],
    uploadedAt: "2026-12-09T16:00:00Z",
    updatedAt: "2026-12-09T16:00:00Z",
  },
  {
    id: "doc_5",
    name: "Legal Compliance Guide",
    fileName: "legal-compliance.pdf",
    category: "legal",
    status: "failed",
    pages: 0,
    version: 1,
    versions: [
      {
        id: "ver_5a",
        version: 1,
        fileName: "legal-compliance.pdf",
        pages: 0,
        uploadedAt: "2026-12-08T09:00:00Z",
        isActive: true,
      },
    ],
    uploadedAt: "2026-12-08T09:00:00Z",
    updatedAt: "2026-12-08T09:00:00Z",
  },
];

const mockCitations: Citation[] = [
  {
    id: 1,
    documentId: "doc_1",
    documentName: "Employee Handbook 2026",
    page: 12,
    quote:
      "Full-time employees are entitled to 20 days of paid time off per year, accrued on a bi-weekly basis. Unused PTO may be carried over up to a maximum of 5 days.",
  },
  {
    id: 2,
    documentId: "doc_1",
    documentName: "Employee Handbook 2026",
    page: 14,
    quote:
      "Employees must submit PTO requests at least two weeks in advance for planned absences exceeding three consecutive days.",
  },
  {
    id: 3,
    documentId: "doc_deleted",
    documentName: "Old HR Policy",
    page: 5,
    quote: "Previous policy required 30-day advance notice for all PTO requests.",
    isDeleted: true,
  },
];

export const mockChats: Chat[] = [
  {
    id: "chat_1",
    title: "PTO Policy Questions",
    documentScope: ["doc_1"],
    messages: [
      {
        id: "msg_1",
        role: "user",
        content: "What is the PTO policy for full-time employees?",
        createdAt: "2026-12-09T10:00:00Z",
      },
      {
        id: "msg_2",
        role: "assistant",
        content:
          "Based on the Employee Handbook, full-time employees are entitled to **20 days of paid time off per year** [1]. PTO is accrued on a bi-weekly basis, and you can carry over up to 5 unused days to the following year.\n\nFor planned absences of more than three consecutive days, you need to submit your request **at least two weeks in advance** [2].\n\nNote: The previous policy had different advance notice requirements [3], but this has been updated in the current handbook.",
        citations: mockCitations,
        searchedFiles: ["Employee Handbook 2026"],
        createdAt: "2026-12-09T10:00:05Z",
      },
    ],
    createdAt: "2026-12-09T10:00:00Z",
    updatedAt: "2026-12-09T10:00:05Z",
  },
  {
    id: "chat_2",
    title: "Inventory Procedures",
    documentScope: ["doc_2"],
    messages: [
      {
        id: "msg_3",
        role: "user",
        content: "How often should we do cycle counts?",
        createdAt: "2026-12-08T14:00:00Z",
      },
      {
        id: "msg_4",
        role: "assistant",
        content:
          "According to the Inventory Management Policy, **cycle counts should be performed weekly** for high-value items (Category A) and **monthly** for standard items (Categories B and C) [1].\n\nThe policy recommends scheduling counts during off-peak hours to minimize operational disruption.",
        citations: [
          {
            id: 1,
            documentId: "doc_2",
            documentName: "Inventory Management Policy",
            page: 8,
            quote:
              "Category A items require weekly cycle counts. Categories B and C items require monthly cycle counts during the first week of each month.",
          },
        ],
        searchedFiles: ["Inventory Management Policy"],
        createdAt: "2026-12-08T14:00:04Z",
      },
    ],
    createdAt: "2026-12-08T14:00:00Z",
    updatedAt: "2026-12-08T14:00:04Z",
  },
  {
    id: "chat_3",
    title: "Security Best Practices",
    documentScope: "all",
    messages: [
      {
        id: "msg_5",
        role: "user",
        content: "What is the company stance on cryptocurrency investments?",
        createdAt: "2026-12-07T09:00:00Z",
      },
      {
        id: "msg_6",
        role: "assistant",
        content:
          "I couldn't find any information about cryptocurrency investments in your uploaded documents. This topic doesn't appear to be covered in the Employee Handbook, Inventory Management Policy, or IT Security Policy.\n\nYou may want to check with the finance department or upload relevant financial policy documents.",
        isNotFound: true,
        searchedFiles: [
          "Employee Handbook 2026",
          "Inventory Management Policy",
          "IT Security Policy",
        ],
        createdAt: "2026-12-07T09:00:03Z",
      },
    ],
    createdAt: "2026-12-07T09:00:00Z",
    updatedAt: "2026-12-07T09:00:03Z",
  },
];

export const mockStreamResponse = `Based on the Employee Handbook, the **remote work policy** allows eligible employees to work remotely up to 3 days per week [1].

Key requirements include:
- Maintaining a dedicated workspace with reliable internet [2]
- Being available during core hours (10 AM - 3 PM local time)
- Attending all mandatory in-person meetings

Your manager must approve your remote work schedule, and it can be modified based on team needs [1].

Note that some roles may have different arrangements based on department requirements.`;

export const mockStreamCitations: Citation[] = [
  {
    id: 1,
    documentId: "doc_1",
    documentName: "Employee Handbook 2026",
    page: 22,
    quote:
      "Eligible employees may work remotely up to three (3) days per week, subject to manager approval. Remote work arrangements are reviewed quarterly.",
  },
  {
    id: 2,
    documentId: "doc_1",
    documentName: "Employee Handbook 2026",
    page: 23,
    quote:
      "Remote employees must maintain a dedicated workspace with a minimum internet speed of 25 Mbps download and ensure a distraction-free environment during working hours.",
  },
];

export const mockNotFoundResponse =
  "I couldn't find any information about this topic in your uploaded documents. The documents I searched don't appear to cover this subject.\n\nTry uploading relevant documents or rephrasing your question.";
