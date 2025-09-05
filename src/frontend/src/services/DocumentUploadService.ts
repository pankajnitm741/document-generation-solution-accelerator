/**
 * Document Upload Service
 * Handles user document uploads and prioritization for content generation
 */

export interface UploadedDocument {
  id: string;
  name: string;
  type: string;
  size: number;
  content?: string;
  uploadDate: Date;
  priority: 'high' | 'medium' | 'low';
  status: 'uploading' | 'processing' | 'ready' | 'error';
  errorMessage?: string;
}

export interface DocumentUploadResult {
  success: boolean;
  document?: UploadedDocument;
  error?: string;
}

export class DocumentUploadService {
  private static uploadedDocuments: UploadedDocument[] = [];
  private static readonly MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
  private static readonly SUPPORTED_TYPES = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
    'text/plain',
    'text/markdown',
    'application/msword' // .doc
  ];

  /**
   * Upload and process a document
   */
  static async uploadDocument(file: File, priority: 'high' | 'medium' | 'low' = 'high'): Promise<DocumentUploadResult> {
    // Validate file
    const validation = this.validateFile(file);
    if (!validation.valid) {
      return {
        success: false,
        error: validation.error
      };
    }

    // Create document entry
    const document: UploadedDocument = {
      id: this.generateId(),
      name: file.name,
      type: file.type,
      size: file.size,
      uploadDate: new Date(),
      priority,
      status: 'uploading'
    };

    this.uploadedDocuments.push(document);

    try {
      // Process the document
      document.status = 'processing';
      
      // For text files, read content directly
      if (file.type === 'text/plain' || file.type === 'text/markdown') {
        document.content = await this.readTextFile(file);
      }

      // Upload to backend for processing
      const formData = new FormData();
      formData.append('file', file);
      formData.append('priority', priority);
      formData.append('documentId', document.id);

      console.log('Uploading document:', file.name, 'Priority:', priority, 'ID:', document.id);

      const response = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData
      });

      console.log('Upload response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Upload failed with status:', response.status, 'Error:', errorText);
        throw new Error(`Upload failed: ${response.status} - ${errorText}`);
      }

      const result = await response.json();
      console.log('Upload result:', result);
      
      document.status = 'ready';
      document.content = result.extractedText || document.content;

      return {
        success: true,
        document
      };

    } catch (error) {
      document.status = 'error';
      document.errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      return {
        success: false,
        error: document.errorMessage
      };
    }
  }

  /**
   * Get all uploaded documents
   */
  static getUploadedDocuments(): UploadedDocument[] {
    return [...this.uploadedDocuments].sort((a, b) => {
      // Sort by priority first, then by upload date
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
      if (priorityDiff !== 0) return priorityDiff;
      
      return b.uploadDate.getTime() - a.uploadDate.getTime();
    });
  }

  /**
   * Remove an uploaded document
   */
  static async removeDocument(documentId: string): Promise<boolean> {
    const index = this.uploadedDocuments.findIndex(doc => doc.id === documentId);
    if (index === -1) return false;

    try {
      // Remove from backend
      await fetch(`/api/documents/${documentId}`, {
        method: 'DELETE'
      });

      // Remove from local storage
      this.uploadedDocuments.splice(index, 1);
      return true;
    } catch (error) {
      console.error('Failed to remove document:', error);
      return false;
    }
  }

  /**
   * Update document priority
   */
  static async updateDocumentPriority(documentId: string, priority: 'high' | 'medium' | 'low'): Promise<boolean> {
    const document = this.uploadedDocuments.find(doc => doc.id === documentId);
    if (!document) return false;

    try {
      // Update on backend
      await fetch(`/api/documents/${documentId}/priority`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ priority })
      });

      // Update locally
      document.priority = priority;
      return true;
    } catch (error) {
      console.error('Failed to update document priority:', error);
      return false;
    }
  }

  /**
   * Get documents by priority
   */
  static getDocumentsByPriority(priority: 'high' | 'medium' | 'low'): UploadedDocument[] {
    return this.uploadedDocuments.filter(doc => doc.priority === priority && doc.status === 'ready');
  }

  /**
   * Clear all uploaded documents
   */
  static async clearAllDocuments(): Promise<void> {
    try {
      await fetch('/api/documents/clear', {
        method: 'DELETE'
      });
      
      this.uploadedDocuments = [];
    } catch (error) {
      console.error('Failed to clear documents:', error);
    }
  }

  /**
   * Validate uploaded file
   */
  private static validateFile(file: File): { valid: boolean; error?: string } {
    if (file.size > this.MAX_FILE_SIZE) {
      return {
        valid: false,
        error: `File size exceeds maximum limit of ${this.MAX_FILE_SIZE / 1024 / 1024}MB`
      };
    }

    if (!this.SUPPORTED_TYPES.includes(file.type)) {
      return {
        valid: false,
        error: `Unsupported file type. Supported types: PDF, Word documents, Text files`
      };
    }

    return { valid: true };
  }

  /**
   * Read text file content
   */
  private static readTextFile(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  /**
   * Generate unique document ID
   */
  private static generateId(): string {
    return `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get document statistics
   */
  static getDocumentStats(): { 
    total: number; 
    byPriority: Record<string, number>; 
    byStatus: Record<string, number> 
  } {
    const byPriority = { high: 0, medium: 0, low: 0 };
    const byStatus = { uploading: 0, processing: 0, ready: 0, error: 0 };

    this.uploadedDocuments.forEach(doc => {
      byPriority[doc.priority]++;
      byStatus[doc.status]++;
    });

    return {
      total: this.uploadedDocuments.length,
      byPriority,
      byStatus
    };
  }
}
