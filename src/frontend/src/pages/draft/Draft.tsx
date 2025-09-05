import { useContext, useEffect, useMemo, useState } from 'react'
import styles from './Draft.module.css'
import { useLocation, useNavigate } from 'react-router-dom'
import TitleCard from '../../components/DraftCards/TitleCard'
import SectionCard from '../../components/DraftCards/SectionCard'
import { 
  Document, 
  Packer, 
  Paragraph, 
  TextRun, 
  HeadingLevel,
  AlignmentType,
  BorderStyle,
  Table,
  TableRow,
  TableCell,
  WidthType,
  ShadingType,
  Header,
  Footer,
  PageNumber,
  ImageRun
} from 'docx'
import { saveAs } from 'file-saver'
import { AppStateContext } from '../../state/AppProvider'
import { CommandBarButton, Stack } from '@fluentui/react';
import { Section } from '../../api/models'
import { TemplateSelector } from '../../components/TemplateSelector/TemplateSelector'
import { DocumentTemplate, DocumentTemplateService } from '../../services/DocumentTemplateService'
import { convertMermaidToBlob } from '../../utils/diagramToImage'

const Draft = (): JSX.Element => {
  const appStateContext = useContext(AppStateContext)
  const location = useLocation()
  const navigate = useNavigate()

  // get draftedDocument from context
  const draftedDocument = appStateContext?.state.draftedDocument
  const currentChat = appStateContext?.state.currentChat
  const draftedDocumentTitle = appStateContext?.state.draftedDocumentTitle;
  const sections = draftedDocument?.sections ?? []

  const isLoadedSections = appStateContext?.state.isLoadedSections

  const [sectionItems, setSectionItems] = useState<Section[]>([])
  const aiWarningLabel = 'AI-generated content may be incorrect'
  const [isExportButtonDisable, setIsExportButtonDisable] = useState<boolean>(false)
  const [selectedTemplate, setSelectedTemplate] = useState<DocumentTemplate>(
    DocumentTemplateService.getCorporateLegalTemplate()
  )

  useMemo(() => {
      currentChat?.title && appStateContext?.dispatch({ type: 'UPDATE_DRAFTED_DOCUMENT_TITLE', payload: currentChat.title })
  }, [currentChat?.title])

  useEffect(() => {
    sections.forEach((item, index) => {
      setTimeout(() => {
        setSectionItems(prevItems => {
          if (!prevItems.some(existingItem => existingItem.title === item.title)) {
            return [...prevItems, item]
          }
          return prevItems
        })
      }, index * 1000)
    })
  }, [sections])

  useEffect(() => {
    if (isLoadedSections && isLoadedSections.length > 0) {
      if (isLoadedSections.length === sections.length) {
        setIsExportButtonDisable(false);
      }
    } else {
      setIsExportButtonDisable(true);
    }
  }, [isLoadedSections, sections])

  if (!draftedDocument) {
    navigate('/')
  }

  const exportToWordWithTemplate = async (template: DocumentTemplate) => {
    // Create professional header using template colors
    const createHeader = () => {
      return new Header({
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [
              new TextRun({
                text: "Document Generation System",
                size: 16,
                color: template.styles.colors.secondary.replace('#', ''),
                font: template.styles.body.font
              })
            ]
          })
        ]
      });
    };

    // Create professional footer
    const createFooter = () => {
      return new Footer({
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "Page ",
                size: 16,
                color: template.styles.colors.text.replace('#', ''),
                font: template.styles.body.font
              }),
              new TextRun({
                children: [PageNumber.CURRENT],
                size: 16,
                color: template.styles.colors.text.replace('#', ''),
                font: template.styles.body.font
              }),
              new TextRun({
                text: " of ",
                size: 16,
                color: template.styles.colors.text.replace('#', ''),
                font: template.styles.body.font
              }),
              new TextRun({
                children: [PageNumber.TOTAL_PAGES],
                size: 16,
                color: template.styles.colors.text.replace('#', ''),
                font: template.styles.body.font
              })
            ]
          })
        ]
      });
    };

    function sanitizeTitle(title: string): string {
      return title.replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')
    }

    // Create document title section
    const createDocumentTitle = () => {
      return [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 600 },
          children: [
            new TextRun({
              text: getTitle().toUpperCase(),
              bold: template.styles.title.bold || true,
              size: template.styles.title.size,
              color: template.styles.title.color?.replace('#', ''),
              font: template.styles.title.font,
              allCaps: true
            })
          ]
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 600 },
          border: {
            bottom: {
              color: template.styles.colors.border.replace('#', ''),
              space: 1,
              style: BorderStyle.SINGLE,
              size: 6
            }
          },
          children: [
            new TextRun({
              text: aiWarningLabel,
              size: template.styles.emphasis.size,
              color: template.styles.emphasis.color?.replace('#', ''),
              italics: template.styles.emphasis.italics || false,
              bold: template.styles.emphasis.bold || false,
              font: template.styles.emphasis.font
            })
          ]
        })
      ];
    };

    // Create section with template formatting (async to handle images)
    const createSection = async (section: any, index: number) => {
      const sectionElements = [
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          spacing: { 
            before: template.styles.heading1.spacing?.before || 400, 
            after: template.styles.heading1.spacing?.after || 200 
          },
          children: [
            new TextRun({
              text: `${index + 1}. ${section.title}`,
              bold: template.styles.heading1.bold || true,
              size: template.styles.heading1.size,
              color: template.styles.heading1.color?.replace('#', ''),
              font: template.styles.heading1.font
            })
          ]
        }),
        // Add decorative line under section title
        new Paragraph({
          spacing: { after: 300 },
          border: {
            bottom: {
              color: template.styles.colors.accent.replace('#', ''),
              space: 1,
              style: BorderStyle.SINGLE,
              size: 3
            }
          },
          children: [new TextRun({ text: "", size: 6 })]
        }),
        // Section content with template typography
        ...section.content
          .split('\n')
          .filter((line: string) => line.trim().length > 0)
          .map((line: string, lineIndex: number) => 
            new Paragraph({
              spacing: { 
                before: lineIndex === 0 ? 0 : 120, 
                after: 120,
                line: template.styles.body.spacing?.line || 360
              },
              indent: { left: 360 },
              children: [
                new TextRun({
                  text: line,
                  size: template.styles.body.size,
                  color: template.styles.body.color?.replace('#', ''),
                  font: template.styles.body.font
                })
              ]
            })
          )
      ];

      // Add diagram image if present
      if (section.diagram && section.diagram.syntax && section.diagram.visible) {
        try {
          console.log(`Adding diagram for section: ${section.title}`);
          // Convert diagram to image
          const imageBlob = await convertMermaidToBlob(section.diagram.syntax);
          
          if (imageBlob) {
            console.log('Successfully converted diagram to image');
            // Convert blob to array buffer
            const imageBuffer = await imageBlob.arrayBuffer();
            
            // Add diagram heading
            sectionElements.push(
              new Paragraph({
                spacing: { before: 300, after: 150 },
                children: [
                  new TextRun({
                    text: `📊 Visual Overview - ${section.diagram.type.charAt(0).toUpperCase() + section.diagram.type.slice(1)} Diagram`,
                    bold: true,
                    size: template.styles.heading2.size,
                    color: template.styles.heading2.color?.replace('#', ''),
                    font: template.styles.heading2.font
                  })
                ]
              })
            );

            // Add the actual diagram image
            sectionElements.push(
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 150, after: 300 },
                children: [
                  new ImageRun({
                    data: new Uint8Array(imageBuffer),
                    transformation: {
                      width: 600,
                      height: 400
                    },
                    type: 'png'
                  })
                ]
              })
            );
          } else {
            console.log('Failed to convert diagram to image, using fallback');
            // Fallback text
            sectionElements.push(
              new Paragraph({
                spacing: { before: 300, after: 300 },
                children: [
                  new TextRun({
                    text: `📊 ${section.diagram.type.charAt(0).toUpperCase() + section.diagram.type.slice(1)} diagram available in the online version`,
                    size: template.styles.body.size,
                    color: template.styles.body.color?.replace('#', ''),
                    font: template.styles.body.font,
                    italics: true
                  })
                ]
              })
            );
          }
        } catch (error) {
          console.error('Error adding diagram to document:', error);
          // Fallback text for errors
          sectionElements.push(
            new Paragraph({
              spacing: { before: 300, after: 300 },
              children: [
                new TextRun({
                  text: "📊 Interactive diagram available in the online version",
                  size: template.styles.body.size,
                  color: template.styles.body.color?.replace('#', ''),
                  font: template.styles.body.font,
                  italics: true
                })
              ]
            })
          );
        }
      }

      // Add spacing after section
      sectionElements.push(
        new Paragraph({
          spacing: { after: 400 },
          children: [new TextRun({ text: "", size: 6 })]
        })
      );

      return sectionElements;
    };

    // Create the document with template styling
    const doc = new Document({
      creator: "Document Generation System",
      title: getTitle(),
      description: `AI-Generated Document with ${template.name} Template`,
      styles: {
        default: {
          heading1: {
            run: {
              size: template.styles.heading1.size,
              bold: template.styles.heading1.bold || true,
              color: template.styles.heading1.color?.replace('#', ''),
              font: template.styles.heading1.font
            },
            paragraph: {
              spacing: { 
                before: template.styles.heading1.spacing?.before || 480, 
                after: template.styles.heading1.spacing?.after || 240 
              }
            }
          },
          heading2: {
            run: {
              size: template.styles.heading2.size,
              bold: template.styles.heading2.bold || true,
              color: template.styles.heading2.color?.replace('#', ''),
              font: template.styles.heading2.font
            },
            paragraph: {
              spacing: { 
                before: template.styles.heading2.spacing?.before || 360, 
                after: template.styles.heading2.spacing?.after || 180 
              }
            }
          }
        }
      },
      sections: [
        {
          properties: {
            page: {
              margin: template.layout.margins
            }
          },
          headers: template.layout.header ? {
            default: createHeader()
          } : undefined,
          footers: template.layout.footer ? {
            default: createFooter()
          } : undefined,
          children: [
            // Document title section
            ...createDocumentTitle(),
            
            // Table of Contents (if enabled in template)
            ...(template.layout.tableOfContents ? [
              new Paragraph({
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 600, after: 300 },
                children: [
                  new TextRun({
                    text: "DOCUMENT SECTIONS",
                    bold: true,
                    size: template.styles.heading2.size,
                    color: template.styles.heading2.color?.replace('#', ''),
                    font: template.styles.heading2.font
                  })
                ]
              }),
              
              // Create table of contents
              new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 1, color: template.styles.colors.border.replace('#', '') },
                  bottom: { style: BorderStyle.SINGLE, size: 1, color: template.styles.colors.border.replace('#', '') },
                  left: { style: BorderStyle.SINGLE, size: 1, color: template.styles.colors.border.replace('#', '') },
                  right: { style: BorderStyle.SINGLE, size: 1, color: template.styles.colors.border.replace('#', '') }
                },
                rows: sections.map((section: any, index: number) => 
                  new TableRow({
                    children: [
                      new TableCell({
                        width: { size: 10, type: WidthType.PERCENTAGE },
                        shading: { fill: template.styles.colors.accent.replace('#', '').substring(0, 6), type: ShadingType.SOLID },
                        children: [
                          new Paragraph({
                            alignment: AlignmentType.CENTER,
                            children: [
                              new TextRun({
                                text: `${index + 1}`,
                                bold: true,
                                size: 18,
                                color: "FFFFFF",
                                font: template.styles.body.font
                              })
                            ]
                          })
                        ]
                      }),
                      new TableCell({
                        width: { size: 90, type: WidthType.PERCENTAGE },
                        children: [
                          new Paragraph({
                            children: [
                              new TextRun({
                                text: section.title,
                                size: 20,
                                color: template.styles.colors.text.replace('#', ''),
                                font: template.styles.body.font
                              })
                            ]
                          })
                        ]
                      })
                    ]
                  })
                )
              }),
              
              // Page break before content
              new Paragraph({
                pageBreakBefore: true,
                children: [new TextRun({ text: "", size: 6 })]
              })
            ] : []),
            
            // Document sections with template formatting
            ...(await Promise.all(sections.map((section: any, index: number) => 
              createSection(section, index)
            ))).flat()
          ]
        }
      ]
    });

    // Generate and save the document with template name
    Packer.toBlob(doc).then(blob => {
      saveAs(blob, `${sanitizeTitle(getTitle())}-${template.name.replace(/\s+/g, '')}.docx`)
    });
  };

  // Keep the old export function for backward compatibility
  const exportToWord = () => {
    exportToWordWithTemplate(selectedTemplate);
  };

  function getTitle() {
    if (appStateContext === undefined) return ''
    return appStateContext.state.draftedDocumentTitle === null ? '' : appStateContext.state.draftedDocumentTitle
  }

  return (
    <div className={styles.layout}>
      <div className={styles.header}>
        <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
          <h1 className={styles.headerTitle}>Document Generation</h1>
          <Stack horizontal tokens={{ childrenGap: 16 }}>
            <TemplateSelector
              selectedTemplate={selectedTemplate}
              onTemplateChange={setSelectedTemplate}
              onExport={exportToWordWithTemplate}
              disabled={isExportButtonDisable}
            />
          </Stack>
        </Stack>
      </div>

      <div className={styles.container}>
        <div className={styles.chatContainer}>
          <div className={styles.chatMessageStream}>
            <TitleCard />
            
            {sections.map((section, index) => (
              <SectionCard key={`section-${index}`} sectionIdx={index} />
            ))}

            <Stack horizontal className={styles.chatInputContainer}>
              <CommandBarButton
                className={styles.exportDocumentIcon}
                iconProps={{ iconName: 'WordDocument' }}
                onClick={exportToWord}
                text="Export to Word"
                disabled={isExportButtonDisable}
              />
            </Stack>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Draft


