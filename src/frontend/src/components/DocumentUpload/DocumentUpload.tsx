import React, { useState, useCallback, useEffect } from 'react';
import { Stack, Text, Button, Icon, ProgressIndicator, Dialog, DialogType, DialogFooter, PrimaryButton, DefaultButton, MessageBar, MessageBarType, Dropdown, IDropdownOption } from '@fluentui/react';
import { DocumentUploadService, UploadedDocument, DocumentUploadResult } from '../../services/DocumentUploadService';
import styles from './DocumentUpload.module.css';

interface DocumentUploadProps {
  onDocumentsChange?: (documents: UploadedDocument[]) => void;
  maxDocuments?: number;
}

export const DocumentUpload: React.FC<DocumentUploadProps> = ({ 
  onDocumentsChange, 
  maxDocuments = 10 
}) => {
  const [uploadedDocuments, setUploadedDocuments] = useState<UploadedDocument[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [documentToDelete, setDocumentToDelete] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: MessageBarType; text: string } | null>(null);

  // Priority options for dropdown
  const priorityOptions: IDropdownOption[] = [
    { key: 'high', text: 'High Priority', data: { icon: 'CircleFill', color: '#d13438' } },
    { key: 'medium', text: 'Medium Priority', data: { icon: 'CircleFill', color: '#ff8c00' } },
    { key: 'low', text: 'Low Priority', data: { icon: 'CircleFill', color: '#107c10' } }
  ];

  // Load documents on component mount
  useEffect(() => {
    const documents = DocumentUploadService.getUploadedDocuments();
    setUploadedDocuments(documents);
    onDocumentsChange?.(documents);
  }, [onDocumentsChange]);

  // Handle file drop
  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const files = Array.from(e.dataTransfer.files);
    await handleFileUpload(files);
  }, []);

  // Handle upload area click
  const handleUploadClick = () => {
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (fileInput) {
      fileInput.click();
    }
  };

  // Handle file input change
  const handleFileInputChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    await handleFileUpload(files);
    // Clear input value to allow re-uploading same file
    e.target.value = '';
  }, []);

  // Handle file upload
  const handleFileUpload = async (files: File[]) => {
    if (files.length === 0) return;

    // Check document limit
    if (uploadedDocuments.length + files.length > maxDocuments) {
      setMessage({
        type: MessageBarType.warning,
        text: `Cannot upload ${files.length} files. Maximum ${maxDocuments} documents allowed. Currently have ${uploadedDocuments.length}.`
      });
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const uploadPromises = files.map(async (file, index) => {
        const result = await DocumentUploadService.uploadDocument(file, 'high');
        setUploadProgress(((index + 1) / files.length) * 100);
        return result;
      });

      const results = await Promise.all(uploadPromises);
      
      // Check for any failures
      const failures = results.filter(r => !r.success);
      const successes = results.filter(r => r.success);

      if (failures.length > 0) {
        setMessage({
          type: MessageBarType.warning,
          text: `${successes.length} documents uploaded successfully. ${failures.length} failed: ${failures.map(f => f.error).join(', ')}`
        });
      } else {
        setMessage({
          type: MessageBarType.success,
          text: `Successfully uploaded ${successes.length} document(s)`
        });
      }

      // Refresh document list
      const updatedDocuments = DocumentUploadService.getUploadedDocuments();
      setUploadedDocuments(updatedDocuments);
      onDocumentsChange?.(updatedDocuments);

    } catch (error) {
      setMessage({
        type: MessageBarType.error,
        text: `Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  // Handle document deletion
  const handleDeleteDocument = async (documentId: string) => {
    const success = await DocumentUploadService.removeDocument(documentId);
    
    if (success) {
      const updatedDocuments = DocumentUploadService.getUploadedDocuments();
      setUploadedDocuments(updatedDocuments);
      onDocumentsChange?.(updatedDocuments);
      setMessage({
        type: MessageBarType.success,
        text: 'Document removed successfully'
      });
    } else {
      setMessage({
        type: MessageBarType.error,
        text: 'Failed to remove document'
      });
    }
    
    setShowConfirmDialog(false);
    setDocumentToDelete(null);
  };

  // Handle priority change
  const handlePriorityChange = async (documentId: string, priority: 'high' | 'medium' | 'low') => {
    const success = await DocumentUploadService.updateDocumentPriority(documentId, priority);
    
    if (success) {
      const updatedDocuments = DocumentUploadService.getUploadedDocuments();
      setUploadedDocuments(updatedDocuments);
      onDocumentsChange?.(updatedDocuments);
    }
  };

  // Clear all documents
  const handleClearAll = async () => {
    await DocumentUploadService.clearAllDocuments();
    setUploadedDocuments([]);
    onDocumentsChange?.([]);
    setMessage({
      type: MessageBarType.success,
      text: 'All documents cleared'
    });
  };

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Get priority color
  const getPriorityColor = (priority: string): string => {
    switch (priority) {
      case 'high': return '#d13438';
      case 'medium': return '#ff8c00';
      case 'low': return '#107c10';
      default: return '#666';
    }
  };

  return (
    <div className={styles.container}>
      {/* Message Bar */}
      {message && (
        <MessageBar
          messageBarType={message.type}
          onDismiss={() => setMessage(null)}
          dismissButtonAriaLabel="Close"
        >
          {message.text}
        </MessageBar>
      )}

      {/* Upload Area */}
      <div className={styles.uploadArea} onClick={handleUploadClick}>
        <Icon iconName="Upload" className={styles.uploadIcon} />
        <Text variant="large" className={styles.uploadText}>
          Drop files here or click to upload
        </Text>
        <Text variant="small" className={styles.uploadSubtext}>
          Supported: PDF, Word documents, Text files (Max: {formatFileSize(10 * 1024 * 1024)})
        </Text>
        
        {/* Priority Information Panel */}
        <div className={styles.priorityInfo}>
          <Text variant="small" className={styles.priorityTitle}>
            *** Document Priority System:
          </Text>
          <Text variant="small" className={styles.priorityText}>
            • <span style={{color: '#d13438', fontWeight: 'bold'}}>High Priority</span>: Primary sources - AI will prioritize these first
          </Text>
          <Text variant="small" className={styles.priorityText}>
            • <span style={{color: '#ff8c00', fontWeight: 'bold'}}>Medium Priority</span>: Supporting information
          </Text>
          <Text variant="small" className={styles.priorityText}>
            • <span style={{color: '#107c10', fontWeight: 'bold'}}>Low Priority</span>: Reference materials
          </Text>
        </div>
        
        <input
          type="file"
          multiple
          accept=".pdf,.docx,.doc,.txt,.md"
          onChange={handleFileInputChange}
          className={styles.fileInput}
        />
        
        {isUploading && (
          <div className={styles.progressContainer}>
            <ProgressIndicator 
              percentComplete={uploadProgress / 100} 
              description={`Uploading... ${Math.round(uploadProgress)}%`}
            />
          </div>
        )}
      </div>

      {/* Document List */}
      {uploadedDocuments.length > 0 && (
        <div className={styles.documentList}>
          <Stack horizontal horizontalAlign="space-between" verticalAlign="center" className={styles.listHeader}>
            <Text variant="large" className={styles.listTitle}>
              Uploaded Documents ({uploadedDocuments.length}/{maxDocuments})
            </Text>
            <Button
              text="Clear All"
              iconProps={{ iconName: 'Delete' }}
              onClick={handleClearAll}
              className={styles.clearButton}
            />
          </Stack>

          {uploadedDocuments.map((document) => (
            <div key={document.id} className={styles.documentItem}>
              <Stack horizontal verticalAlign="center" className={styles.documentInfo}>
                <Icon
                  iconName={document.type.includes('pdf') ? 'PDF' : 'WordDocument'}
                  className={styles.documentIcon}
                />
                
                <Stack className={styles.documentDetails}>
                  <Text variant="medium" className={styles.documentName}>
                    {document.name}
                  </Text>
                  <Text variant="small" className={styles.documentMeta}>
                    {formatFileSize(document.size)} • {document.uploadDate.toLocaleDateString()}
                  </Text>
                </Stack>

                <div className={styles.documentActions}>
                  {/* Priority Dropdown */}
                  <Dropdown
                    selectedKey={document.priority}
                    options={priorityOptions}
                    onChange={(_, option) => option && handlePriorityChange(document.id, option.key as any)}
                    onRenderOption={(option) => (
                      <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
                        <Icon
                          iconName={option?.data?.icon}
                          style={{ color: option?.data?.color }}
                        />
                        <Text>{option?.text}</Text>
                      </Stack>
                    )}
                    className={styles.priorityDropdown}
                  />

                  {/* Status Indicator */}
                  <div className={styles.statusContainer}>
                    {document.status === 'ready' && (
                      <Icon iconName="CheckMark" className={styles.statusReady} />
                    )}
                    {document.status === 'processing' && (
                      <Icon iconName="Sync" className={styles.statusProcessing} />
                    )}
                    {document.status === 'error' && (
                      <Icon iconName="Error" className={styles.statusError} title={document.errorMessage} />
                    )}
                  </div>

                  {/* Delete Button */}
                  <Button
                    iconProps={{ iconName: 'Delete' }}
                    onClick={() => {
                      setDocumentToDelete(document.id);
                      setShowConfirmDialog(true);
                    }}
                    className={styles.deleteButton}
                    title="Remove document"
                  />
                </div>
              </Stack>

              {/* Priority Indicator */}
              <div
                className={styles.priorityIndicator}
                style={{ backgroundColor: getPriorityColor(document.priority) }}
              />
            </div>
          ))}
        </div>
      )}

      {/* Confirmation Dialog */}
      <Dialog
        hidden={!showConfirmDialog}
        onDismiss={() => setShowConfirmDialog(false)}
        dialogContentProps={{
          type: DialogType.normal,
          title: 'Remove Document',
          subText: 'Are you sure you want to remove this document? This action cannot be undone.'
        }}
      >
        <DialogFooter>
          <PrimaryButton
            onClick={() => documentToDelete && handleDeleteDocument(documentToDelete)}
            text="Remove"
          />
          <DefaultButton
            onClick={() => setShowConfirmDialog(false)}
            text="Cancel"
          />
        </DialogFooter>
      </Dialog>
    </div>
  );
};
