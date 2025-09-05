import React, { useContext, useEffect, useState } from 'react'
import { Stack } from '@fluentui/react'
import { AppStateContext } from '../../state/AppProvider'
import { sectionGenerate, SectionGenerateRequest, diagramGenerate, DiagramGenerateRequest } from '../../api'
import { Section } from '../../api/models'
import { Spinner } from '@fluentui/react'
import GenerateIcon from '../../assets/Generate.svg'
import type { PopoverProps } from '@fluentui/react-components'
import { Dismiss16Regular } from '@fluentui/react-icons'
import { Textarea, makeStyles, Text, Popover, PopoverSurface, PopoverTrigger, Button } from '@fluentui/react-components'
import { useLocation } from 'react-router-dom'
import { DocumentUploadService, UploadedDocument } from '../../services/DocumentUploadService'
import { DiagramViewer } from '../DiagramViewer'

interface SectionCardProps {
  sectionIdx: number
}

const useStyles = makeStyles({
  sectionCard: {
    padding: '16px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    backgroundColor: '#fff',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)'
  },
  sectionTitle: {
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '8px'
  },
  generateButton: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #B3B0AD',
    width: '117px',
    height: '32px',
    padding: '0',
    borderRadius: '4px'
  },

  popoverSurface: {
    width: '50%',
    flexDirection: 'column',
    gap: '2rem',
    backgroundColor: '#EDEBE9'
  },

  popoverTextHeader: {
    fontSize: '1.25rem',
    fontWeight: 'bold'
  },

  popoverTextarea: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: '4px',
    // margin top and bottom
    margin: '0.5rem 0',
    padding: '0.5rem',
    '&::selection': {
      backgroundColor: '#FFD6A5'
    }
  },

  popoverGenerateButton: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #B3B0AD',
    width: '117px',
    height: '32px',
    padding: '0',
    borderRadius: '4px'
  },

  dismissButton: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #B3B0AD',
    width: '18px',
    height: '18px',
    borderRadius: '4px'
  },

  sectionContentContainer: {
    height: '200px',
    backgroundColor: '#FFFFFF',
    borderRadius: '4px',
    border: '1px solid #B3B0AD',
    alignItems: 'normal'
  },

  sectionContentTextarea: {
    width: '100%',
    height: '100%',
    padding: '0.5rem',
    minHeight: '150px',
    '&::selection': {
      backgroundColor: '#FFD6A5'
    }
  },
  disclaimerText: {
    marginLeft: '5px',
    marginTop: '8px',
    textAlign: 'left',
    fontSize: '12px',
    color: '#888'
  },

  characterCounter: {
    marginRight: '5px',
    fontSize: '12px',
    color: '#888',
    alignSelf: 'end'
  }
})

const SectionCard = ({ sectionIdx  }: SectionCardProps) => {
  const location = useLocation()
  const classes = useStyles()
  const [isLoading, setIsLoading] = useState(false)
  const [documentsUsed, setDocumentsUsed] = useState<{high: number, medium: number, low: number} | null>(null)
  const [isPopoverOpen, setIsPopoverOpen] = useState(false)
  const appStateContext = useContext(AppStateContext)
  const [charCount, setCharCount] = useState(0)
  const [isManuallyCleared, setIsManuallyCleared] = useState(false)
  const [diagramSyntax, setDiagramSyntax] = useState<string>('')
  const [diagramType, setDiagramType] = useState<string>('')
  const [isDiagramLoading, setIsDiagramLoading] = useState(false)
  const [showDiagram, setShowDiagram] = useState(false)
  const [hasDiagram, setHasDiagram] = useState(false)

  if (!appStateContext) {
    throw new Error('useAppState must be used within a AppStateProvider')
  }

  const section = appStateContext.state.draftedDocument?.sections[sectionIdx]
  if (!section) {
    throw new Error('Section not found')
  }

  const sectionTitle = section.title
  const sectionDescription = section.description
  const sectionContent = section.content
  const sectionCharacterLimit = 2000

  // Check if this section should have diagram generation available
  const shouldAllowDiagrams = () => {
    const titleLower = sectionTitle.toLowerCase()
    const nonDiagramSections = ['title', 'abstract', 'summary', 'conclusion', 'references', 'bibliography', 'acknowledgments', 'appendix']
    return !nonDiagramSections.some(keyword => titleLower.includes(keyword))
  }

  // Load existing diagram data from section state
  useEffect(() => {
    if (section.diagram) {
      setDiagramSyntax(section.diagram.syntax)
      setDiagramType(section.diagram.type)
      setHasDiagram(true)
      setShowDiagram(section.diagram.visible)
    }
  }, [section.diagram])

  useEffect(() => {
    setCharCount(sectionContent.length)
  }, [location])


  useEffect(() => {
    if (appStateContext.state?.failedSections.length >0 && appStateContext.state?.failedSections[0].title === sectionTitle && isLoading && !appStateContext.state.isFailedReqInitiated) {
      const tempItem = {
        title: sectionTitle,
        description: sectionDescription,
        content: sectionContent
      }
        appStateContext?.dispatch({ type: 'REMOVED_FAILED_SECTION', payload: {section : tempItem} })
        appStateContext?.dispatch({ type: 'UPDATE_SECTION_API_REQ_STATUS', payload:  true })
        fetchSectionContent(sectionTitle,sectionDescription, 'failed');      
    }
  }, [appStateContext.state.failedSections]);

  const handleOpenChange: PopoverProps['onOpenChange'] = (e, data) => setIsPopoverOpen(data.open || false)

  async function fetchSectionContent(sectionTitle: string, sectionDescription: string , isReqFrom = '') {
    setIsLoading(true)
    
    // Get uploaded documents and organize by priority
    const uploadedDocuments = DocumentUploadService.getUploadedDocuments();
    const highPriorityDocs = uploadedDocuments.filter(doc => doc.priority === 'high' && doc.status === 'ready');
    const mediumPriorityDocs = uploadedDocuments.filter(doc => doc.priority === 'medium' && doc.status === 'ready');
    const lowPriorityDocs = uploadedDocuments.filter(doc => doc.priority === 'low' && doc.status === 'ready');
    
    const hasUploadedDocs = highPriorityDocs.length > 0 || mediumPriorityDocs.length > 0 || lowPriorityDocs.length > 0;
    
    const sectionGenerateRequest: SectionGenerateRequest = { 
      sectionTitle, 
      sectionDescription,
      uploadedDocuments: {
        high: highPriorityDocs.map(doc => ({ id: doc.id, name: doc.name, content: doc.content || '' })),
        medium: mediumPriorityDocs.map(doc => ({ id: doc.id, name: doc.name, content: doc.content || '' })),
        low: lowPriorityDocs.map(doc => ({ id: doc.id, name: doc.name, content: doc.content || '' }))
      }
    }

    // Log document usage for user feedback
    if (hasUploadedDocs) {
      console.log(`*** Generating section "${sectionTitle}" using ${highPriorityDocs.length} high, ${mediumPriorityDocs.length} medium, and ${lowPriorityDocs.length} low priority documents`);
      setDocumentsUsed({
        high: highPriorityDocs.length,
        medium: mediumPriorityDocs.length,
        low: lowPriorityDocs.length
      });
    } else {
      setDocumentsUsed(null);
    }

    const response = await sectionGenerate(sectionGenerateRequest)
    const responseBody = await response.json()

    if(responseBody?.error?.includes("429")) {
      const failedSectionItems = {
        title: sectionTitle,
        description: sectionDescription,
        content: sectionContent
      }
      appStateContext?.dispatch({ type: 'ADD_FAILED_SECTION', payload:  failedSectionItems })
      if(isReqFrom == 'failed')
      appStateContext?.dispatch({ type: 'UPDATE_SECTION_API_REQ_STATUS', payload:  false })
      
      setTimeout(()=>{
      },5000)
      
    }else{
      const updatedSection: Section = {
        title: sectionTitle,
        description: sectionDescription,
        content: responseBody.section_content
      }
      appStateContext?.dispatch({ type: 'UPDATE_SECTION', payload: { sectionIdx: sectionIdx, section: updatedSection } })
      let content = updatedSection.content || ''
  
      // limit the character count to 2000
      if (content.length > sectionCharacterLimit) {
        content = content.slice(0, sectionCharacterLimit)
      }
  
      setCharCount(content.length)
      setIsLoading(false)
      setDocumentsUsed(null) // Clear document usage indicator
      appStateContext?.dispatch({ type: 'REMOVED_FAILED_SECTION', payload: {section : updatedSection} })

      appStateContext?.dispatch({ type: 'UPDATE_IS_LOADED_SECTIONS', payload: {section : updatedSection} })


      if(isReqFrom == 'failed')
        appStateContext?.dispatch({ type: 'UPDATE_SECTION_API_REQ_STATUS', payload:  false })
    }

    
  }

  async function generateDiagram() {
    setIsDiagramLoading(true)
    
    try {
      const diagramRequest: DiagramGenerateRequest = {
        sectionTitle,
        sectionDescription,
        sectionContent: sectionContent || undefined
      }
      
      const response = await diagramGenerate(diagramRequest)
      const responseBody = await response.json()
      
      if (response.ok && responseBody.diagram_syntax) {
        setDiagramSyntax(responseBody.diagram_syntax)
        setDiagramType(responseBody.diagram_type || 'flowchart')
        setHasDiagram(true)
        
        // Update the section in state with diagram data
        const updatedSection: Section = {
          title: sectionTitle,
          content: sectionContent,
          description: sectionDescription,
          diagram: {
            syntax: responseBody.diagram_syntax,
            type: responseBody.diagram_type || 'flowchart',
            visible: true
          }
        }
        appStateContext?.dispatch({ 
          type: 'UPDATE_SECTION', 
          payload: { sectionIdx: sectionIdx, section: updatedSection } 
        })
        
        setShowDiagram(true)
      } else if (responseBody.message) {
        console.log('Diagram not generated:', responseBody.message)
        // Section doesn't need a diagram
      } else {
        console.error('Failed to generate diagram:', responseBody.error)
      }
    } catch (error) {
      console.error('Error generating diagram:', error)
    } finally {
      setIsDiagramLoading(false)
    }
  }

  const toggleDiagramVisibility = () => {
    setShowDiagram(!showDiagram)
    if (section && section.diagram) {
      const updatedSection: Section = {
        title: sectionTitle,
        content: sectionContent,
        description: sectionDescription,
        diagram: {
          ...section.diagram,
          visible: !showDiagram
        }
      }
      appStateContext?.dispatch({ 
        type: 'UPDATE_SECTION', 
        payload: { sectionIdx: sectionIdx, section: updatedSection } 
      })
    }
  }



  useEffect(() => {
    if (sectionContent === '' && !isLoading && !isManuallyCleared) {
      fetchSectionContent(sectionTitle, sectionDescription)
    }else {
      if(sectionContent!='' && !isLoading){
        const updatedSection: Section = {...section}
        appStateContext?.dispatch({ type: 'UPDATE_IS_LOADED_SECTIONS', payload: {section : updatedSection} })
      }
    }
  }, [sectionContent, isLoading, isManuallyCleared])

  return (
    <Stack className={classes.sectionCard}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="center" style={{ marginBottom: '1rem' }}>
        <Text className={classes.sectionTitle}>{sectionTitle}</Text>
        <Popover open={isPopoverOpen} onOpenChange={handleOpenChange} positioning="below-end" size="large">
          <PopoverTrigger disableButtonEnhancement>
            <Button icon={<img src={GenerateIcon} alt="Generate" />} className={classes.generateButton}>
              Generate
            </Button>
          </PopoverTrigger>

          <PopoverSurface className={classes.popoverSurface}>
            <Stack horizontal horizontalAlign="space-between" style={{ marginBottom: '.25rem' }}>
              <Text>Regenerate {sectionTitle}</Text>
              <Button
                className={classes.dismissButton}
                icon={<Dismiss16Regular />}
                onClick={() => {
                  setIsPopoverOpen(false)
                }}
                data-testid="close-popover-btn"
              />
            </Stack>

            <Textarea
              id="popover-textarea"
              appearance="outline"
              size="large"
              defaultValue={sectionDescription}
              className={classes.popoverTextarea}
              textarea={{ className: classes.popoverTextarea }}
              data-testid="popover-textarea-element"
            />

            <Stack horizontal style={{ justifyContent: 'space-between' }}>
              <div />
              <Button
                appearance="outline"
                onClick={() => {
                  // get section description from textarea
                  const updatedSectionDescription = document.getElementById('popover-textarea')?.textContent || ''

                  if (!updatedSectionDescription) {
                    console.error('Section description is empty')
                    return
                  }
                  appStateContext?.dispatch({ type: 'UPDATE_IS_LOADED_SECTIONS', payload: {section : null, 'title' : sectionTitle ,'act' :'removeItem'  } })

                  setIsPopoverOpen(false)
                  fetchSectionContent(sectionTitle, updatedSectionDescription)
                }}
                data-testid="generate-btn-in-popover"
                className={classes.popoverGenerateButton}>
                Generate
              </Button>
            </Stack>
          </PopoverSurface>
        </Popover>
      </Stack>

      <Stack verticalAlign="center" horizontalAlign="center" className={classes.sectionContentContainer}>
        {(isLoading && (
          <Stack horizontalAlign="center" tokens={{ childrenGap: 8 }}>
            <Spinner id='section-card-spinner' />
            {documentsUsed && (
              <div style={{ color: '#0078d4', fontWeight: 600, textAlign: 'center', fontSize: '12px' }}>
                *** Using uploaded documents: {documentsUsed.high > 0 && `${documentsUsed.high} high priority`}
                {documentsUsed.medium > 0 && `${documentsUsed.high > 0 ? ', ' : ''}${documentsUsed.medium} medium priority`}
                {documentsUsed.low > 0 && `${(documentsUsed.high > 0 || documentsUsed.medium > 0) ? ', ' : ''}${documentsUsed.low} low priority`}
              </div>
            )}
          </Stack>
        )) || (
          <>
            <Textarea
              appearance="outline"
              size="large"
              defaultValue={sectionContent}
              maxLength={sectionCharacterLimit}
              onChange={(e, data) => {
                const content = data.value || ''
                if (content === '') {
                  setIsManuallyCleared(true)
                } else {
                  setIsManuallyCleared(false)
                }
                setCharCount(content.length)
                const updatedSection: Section = {
                  title: sectionTitle,
                  description: sectionDescription,
                  content: content
                }
                appStateContext?.dispatch({
                  type: 'UPDATE_SECTION',
                  payload: { sectionIdx: sectionIdx, section: updatedSection }
                })
              }}
              textarea={{ className: classes.sectionContentTextarea }}
            />
            <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
              <Text className={classes.disclaimerText}>AI-generated content may be incorrect</Text>
              <Stack horizontal tokens={{ childrenGap: 8 }}>
                {shouldAllowDiagrams() && (
                  <>
                    <Button 
                      appearance="outline" 
                      size="small"
                      onClick={generateDiagram}
                      disabled={isDiagramLoading || !sectionContent.trim()}
                    >
                      {isDiagramLoading ? 'Generating...' : hasDiagram ? 'Regenerate Diagram' : 'Generate Diagram'}
                    </Button>
                    {hasDiagram && (
                      <Button 
                        appearance="outline" 
                        size="small"
                        onClick={toggleDiagramVisibility}
                        disabled={isDiagramLoading}
                      >
                        {showDiagram ? 'Hide Diagram' : 'Show Diagram'}
                      </Button>
                    )}
                    {diagramType && hasDiagram && (
                      <Text style={{ fontSize: '11px', color: '#666', alignSelf: 'center' }}>
                        ({diagramType})
                      </Text>
                    )}
                  </>
                )}
                <Text className={classes.characterCounter}>{sectionCharacterLimit - charCount} characters remaining</Text>
              </Stack>
            </Stack>
          </>
        )}
      </Stack>
      
      {/* Diagram Display */}
      {showDiagram && diagramSyntax && (
        <DiagramViewer 
          syntax={diagramSyntax} 
          title={`${sectionTitle} - Visual Overview`}
          type={diagramType}
        />
      )}
    </Stack>
  )
}

export default SectionCard
