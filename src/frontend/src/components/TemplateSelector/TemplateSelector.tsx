import React, { useState } from 'react';
import { 
  Dropdown, 
  IDropdownOption, 
  Stack, 
  Text, 
  CommandBarButton,
  Dialog,
  DialogType,
  DialogFooter,
  PrimaryButton,
  DefaultButton
} from '@fluentui/react';
import { DocumentTemplate, DocumentTemplateService } from '../../services/DocumentTemplateService';
import styles from './TemplateSelector.module.css';

interface TemplateSelectorProps {
  selectedTemplate: DocumentTemplate;
  onTemplateChange: (template: DocumentTemplate) => void;
  onExport: (template: DocumentTemplate) => void;
  disabled?: boolean;
}

export const TemplateSelector: React.FC<TemplateSelectorProps> = ({
  selectedTemplate,
  onTemplateChange,
  onExport,
  disabled = false
}) => {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<DocumentTemplate | null>(null);

  const templates = DocumentTemplateService.getAllTemplates();
  
  const templateOptions: IDropdownOption[] = templates.map(template => ({
    key: template.name,
    text: template.name,
    data: template
  }));

  const handleTemplateChange = (_event: React.FormEvent<HTMLDivElement>, option?: IDropdownOption) => {
    if (option && option.data) {
      onTemplateChange(option.data as DocumentTemplate);
    }
  };

  const handlePreviewTemplate = (template: DocumentTemplate) => {
    setPreviewTemplate(template);
    setIsPreviewOpen(true);
  };

  const handleExportWithTemplate = () => {
    onExport(selectedTemplate);
  };

  const renderTemplatePreview = (template: DocumentTemplate) => {
    return (
      <Stack className={styles.previewContainer}>
        <Stack className={styles.previewHeader}>
          <Text variant="large" style={{ color: template.styles.title.color }}>
            {template.name} Template
          </Text>
          <Text variant="medium">{template.description}</Text>
        </Stack>
        
        <Stack className={styles.stylePreview}>
          <div style={{ 
            fontFamily: template.styles.title.font, 
            fontSize: '24px', 
            fontWeight: template.styles.title.bold ? 'bold' : 'normal',
            color: template.styles.title.color,
            marginBottom: '16px'
          }}>
            Document Title Example
          </div>
          
          <div style={{ 
            fontFamily: template.styles.heading1.font, 
            fontSize: '20px', 
            fontWeight: template.styles.heading1.bold ? 'bold' : 'normal',
            color: template.styles.heading1.color,
            marginBottom: '12px'
          }}>
            1. Section Heading Example
          </div>
          
          <div style={{ 
            fontFamily: template.styles.body.font, 
            fontSize: '16px', 
            color: template.styles.body.color,
            lineHeight: '1.5',
            marginBottom: '8px'
          }}>
            This is how body text will appear in your document. The formatting includes proper spacing, professional fonts, and readable typography.
          </div>
          
          <div style={{ 
            fontFamily: template.styles.emphasis.font, 
            fontSize: '14px', 
            fontWeight: template.styles.emphasis.bold ? 'bold' : 'normal',
            fontStyle: template.styles.emphasis.italics ? 'italic' : 'normal',
            color: template.styles.emphasis.color
          }}>
            AI-generated content may be incorrect
          </div>
        </Stack>

        <Stack className={styles.colorScheme}>
          <Text variant="medium" style={{ marginBottom: '8px' }}>Color Scheme:</Text>
          <Stack horizontal tokens={{ childrenGap: 8 }}>
            <div 
              className={styles.colorSwatch} 
              style={{ backgroundColor: template.styles.colors.primary }}
              title="Primary Color"
            />
            <div 
              className={styles.colorSwatch} 
              style={{ backgroundColor: template.styles.colors.secondary }}
              title="Secondary Color"
            />
            <div 
              className={styles.colorSwatch} 
              style={{ backgroundColor: template.styles.colors.accent }}
              title="Accent Color"
            />
            <div 
              className={styles.colorSwatch} 
              style={{ backgroundColor: template.styles.colors.border }}
              title="Border Color"
            />
          </Stack>
        </Stack>
      </Stack>
    );
  };

  return (
    <Stack className={styles.container}>
      <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 16 }}>
        <Stack className={styles.selectorSection}>
          <Text variant="medium" className={styles.label}>
            Document Template:
          </Text>
          <Dropdown
            options={templateOptions}
            selectedKey={selectedTemplate.name}
            onChange={handleTemplateChange}
            placeholder="Select a template style"
            disabled={disabled}
            className={styles.dropdown}
          />
        </Stack>

        <CommandBarButton
          iconProps={{ iconName: 'View' }}
          text="Preview"
          onClick={() => handlePreviewTemplate(selectedTemplate)}
          disabled={disabled}
          className={styles.previewButton}
        />

        <CommandBarButton
          iconProps={{ iconName: 'WordDocument' }}
          text="Export with Template"
          onClick={handleExportWithTemplate}
          disabled={disabled}
          primary
          className={styles.exportButton}
          styles={{
            root: {
              backgroundColor: selectedTemplate.styles.colors.primary,
              borderColor: selectedTemplate.styles.colors.primary
            },
            rootHovered: {
              backgroundColor: selectedTemplate.styles.colors.secondary,
              borderColor: selectedTemplate.styles.colors.secondary
            }
          }}
        />
      </Stack>

      <Dialog
        hidden={!isPreviewOpen}
        onDismiss={() => setIsPreviewOpen(false)}
        dialogContentProps={{
          type: DialogType.normal,
          title: 'Template Preview',
          subText: previewTemplate ? `Preview of ${previewTemplate.name} formatting style` : ''
        }}
        modalProps={{
          isBlocking: false
        }}
        minWidth={600}
        maxWidth={800}
      >
        {previewTemplate && renderTemplatePreview(previewTemplate)}
        
        <DialogFooter>
          <PrimaryButton 
            onClick={() => {
              if (previewTemplate) {
                onTemplateChange(previewTemplate);
              }
              setIsPreviewOpen(false);
            }} 
            text="Use This Template" 
          />
          <DefaultButton onClick={() => setIsPreviewOpen(false)} text="Cancel" />
        </DialogFooter>
      </Dialog>
    </Stack>
  );
};
