import React, { useEffect, useRef } from 'react';
import mermaid from 'mermaid';
import { makeStyles } from '@fluentui/react-components';

interface DiagramViewerProps {
  syntax: string;
  title?: string;
  type?: string;
}

const useStyles = makeStyles({
  container: {
    margin: '16px 0',
    padding: '16px',
    backgroundColor: '#f9f9f9',
    borderRadius: '8px',
    border: '1px solid #e1e1e1'
  },
  title: {
    fontSize: '14px',
    fontWeight: 'bold',
    marginBottom: '12px',
    color: '#323130'
  },
  diagramContainer: {
    textAlign: 'center',
    '& svg': {
      maxWidth: '100%',
      height: 'auto'
    }
  },
  error: {
    color: '#d13438',
    fontSize: '12px',
    fontStyle: 'italic'
  }
});

export const DiagramViewer: React.FC<DiagramViewerProps> = ({ syntax, title, type }) => {
  const diagramRef = useRef<HTMLDivElement>(null);
  const styles = useStyles();

  useEffect(() => {
    const renderDiagram = async () => {
      if (!diagramRef.current || !syntax) return;

      try {
        // Initialize mermaid
        mermaid.initialize({
          startOnLoad: true,
          theme: 'neutral',
          securityLevel: 'loose',
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          flowchart: {
            htmlLabels: true,
            curve: 'basis'
          }
        });

        // Clear previous content
        diagramRef.current.innerHTML = '';

        // Generate unique ID for this diagram
        const diagramId = `diagram-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        // Render the diagram
        const { svg } = await mermaid.render(diagramId, syntax);
        diagramRef.current.innerHTML = svg;
      } catch (error) {
        console.error('Error rendering diagram:', error);
        if (diagramRef.current) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          diagramRef.current.innerHTML = `<div class="${styles.error}">Error rendering diagram: ${errorMessage}</div>`;
        }
      }
    };

    renderDiagram();
  }, [syntax, styles.error]);

  if (!syntax) return null;

  return (
    <div className={styles.container}>
      {title && <div className={styles.title}>{title}</div>}
      {type && (
        <div style={{ fontSize: '12px', color: '#666', marginBottom: '8px' }}>
          Diagram Type: {type.charAt(0).toUpperCase() + type.slice(1)}
        </div>
      )}
      <div className={styles.diagramContainer} ref={diagramRef}></div>
    </div>
  );
};
