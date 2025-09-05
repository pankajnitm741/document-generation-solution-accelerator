import mermaid from 'mermaid';
import html2canvas from 'html2canvas';

// Initialize mermaid with better configuration for image generation
mermaid.initialize({
  startOnLoad: false,
  theme: 'neutral',
  securityLevel: 'loose',
  fontFamily: 'Arial, sans-serif',
  fontSize: 14,
  flowchart: {
    useMaxWidth: true,
    htmlLabels: true,
    curve: 'basis'
  },
  sequence: {
    useMaxWidth: true,
    wrap: true
  },
  pie: {
    useMaxWidth: true
  }
});

export async function convertMermaidToImage(syntax: string): Promise<string | null> {
  try {
    // Create a temporary container
    const tempContainer = document.createElement('div');
    tempContainer.style.position = 'absolute';
    tempContainer.style.top = '-9999px';
    tempContainer.style.left = '-9999px';
    tempContainer.style.width = '800px';
    tempContainer.style.backgroundColor = 'white';
    tempContainer.style.padding = '20px';
    tempContainer.style.fontFamily = 'Arial, sans-serif';
    
    document.body.appendChild(tempContainer);

    // Generate unique ID for this diagram
    const diagramId = `diagram_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Render the mermaid diagram
    const { svg } = await mermaid.render(diagramId, syntax);
    tempContainer.innerHTML = svg;

    // Convert to canvas and then to image
    const canvas = await html2canvas(tempContainer, {
      backgroundColor: 'white',
      scale: 2, // Higher resolution
      useCORS: true,
      allowTaint: true,
      width: 800,
      height: tempContainer.scrollHeight + 40
    });

    // Convert canvas to base64 image
    const imageDataUrl = canvas.toDataURL('image/png', 1.0);

    // Cleanup
    document.body.removeChild(tempContainer);

    return imageDataUrl;
  } catch (error) {
    console.error('Error converting Mermaid to image:', error);
    return null;
  }
}

export async function convertMermaidToBlob(syntax: string): Promise<Blob | null> {
  try {
    const imageDataUrl = await convertMermaidToImage(syntax);
    if (!imageDataUrl) return null;

    // Convert data URL to blob
    const response = await fetch(imageDataUrl);
    return await response.blob();
  } catch (error) {
    console.error('Error converting Mermaid to blob:', error);
    return null;
  }
}

export function getImageDimensionsFromDataUrl(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.width, height: img.height });
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}
