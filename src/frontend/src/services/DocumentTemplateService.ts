/**
 * Document Template Service
 * Handles formatting templates and styling configurations
 */

export interface DocumentTemplate {
  name: string;
  description: string;
  styles: DocumentStyles;
  layout: LayoutConfig;
}

export interface DocumentStyles {
  title: TextStyle;
  heading1: TextStyle;
  heading2: TextStyle;
  body: TextStyle;
  emphasis: TextStyle;
  colors: ColorScheme;
}

export interface TextStyle {
  font: string;
  size: number;
  bold?: boolean;
  italics?: boolean;
  color?: string;
  spacing?: SpacingConfig;
}

export interface SpacingConfig {
  before?: number;
  after?: number;
  line?: number;
}

export interface ColorScheme {
  primary: string;
  secondary: string;
  accent: string;
  text: string;
  background: string;
  border: string;
}

export interface LayoutConfig {
  margins: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  pageSize: 'A4' | 'Letter';
  orientation: 'portrait' | 'landscape';
  header: boolean;
  footer: boolean;
  tableOfContents: boolean;
}

/**
 * Predefined professional templates based on common legal document formats
 */
export class DocumentTemplateService {
  
  /**
   * Corporate Legal Template - inspired by law firm documents
   */
  static getCorporateLegalTemplate(): DocumentTemplate {
    return {
      name: "Corporate Legal",
      description: "Professional legal document formatting with traditional styling",
      styles: {
        title: {
          font: "Times New Roman",
          size: 36,
          bold: true,
          color: "1F4E79",
          spacing: { before: 400, after: 600 }
        },
        heading1: {
          font: "Times New Roman",
          size: 28,
          bold: true,
          color: "2F5496",
          spacing: { before: 480, after: 240 }
        },
        heading2: {
          font: "Times New Roman",
          size: 24,
          bold: true,
          color: "4472C4",
          spacing: { before: 360, after: 180 }
        },
        body: {
          font: "Times New Roman",
          size: 22,
          color: "333333",
          spacing: { line: 360 }
        },
        emphasis: {
          font: "Times New Roman",
          size: 20,
          italics: true,
          color: "C5504B"
        },
        colors: {
          primary: "#1F4E79",
          secondary: "#2F5496",
          accent: "#4472C4",
          text: "#333333",
          background: "#FFFFFF",
          border: "#BDD7EE"
        }
      },
      layout: {
        margins: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
        pageSize: 'Letter',
        orientation: 'portrait',
        header: true,
        footer: true,
        tableOfContents: true
      }
    };
  }

  /**
   * Modern Business Template - clean and contemporary
   */
  static getModernBusinessTemplate(): DocumentTemplate {
    return {
      name: "Modern Business",
      description: "Clean, modern formatting suitable for business documents",
      styles: {
        title: {
          font: "Calibri Light",
          size: 40,
          bold: true,
          color: "0F4C75",
          spacing: { before: 400, after: 600 }
        },
        heading1: {
          font: "Calibri",
          size: 30,
          bold: true,
          color: "3282B8",
          spacing: { before: 480, after: 240 }
        },
        heading2: {
          font: "Calibri",
          size: 26,
          bold: true,
          color: "0F4C75",
          spacing: { before: 360, after: 180 }
        },
        body: {
          font: "Calibri",
          size: 22,
          color: "2C3E50",
          spacing: { line: 360 }
        },
        emphasis: {
          font: "Calibri",
          size: 20,
          bold: true,
          color: "E74C3C"
        },
        colors: {
          primary: "#0F4C75",
          secondary: "#3282B8",
          accent: "#BBE1FA",
          text: "#2C3E50",
          background: "#FFFFFF",
          border: "#3282B8"
        }
      },
      layout: {
        margins: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
        pageSize: 'A4',
        orientation: 'portrait',
        header: true,
        footer: true,
        tableOfContents: true
      }
    };
  }

  /**
   * Financial Services Template - conservative and trustworthy
   */
  static getFinancialServicesTemplate(): DocumentTemplate {
    return {
      name: "Financial Services",
      description: "Conservative styling for financial and banking documents",
      styles: {
        title: {
          font: "Arial",
          size: 32,
          bold: true,
          color: "1B4332",
          spacing: { before: 400, after: 600 }
        },
        heading1: {
          font: "Arial",
          size: 26,
          bold: true,
          color: "2D6A4F",
          spacing: { before: 480, after: 240 }
        },
        heading2: {
          font: "Arial",
          size: 22,
          bold: true,
          color: "40916C",
          spacing: { before: 360, after: 180 }
        },
        body: {
          font: "Arial",
          size: 20,
          color: "343A40",
          spacing: { line: 360 }
        },
        emphasis: {
          font: "Arial",
          size: 18,
          bold: true,
          color: "D00000"
        },
        colors: {
          primary: "#1B4332",
          secondary: "#2D6A4F",
          accent: "#52B788",
          text: "#343A40",
          background: "#FFFFFF",
          border: "#74C69D"
        }
      },
      layout: {
        margins: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
        pageSize: 'Letter',
        orientation: 'portrait',
        header: true,
        footer: true,
        tableOfContents: true
      }
    };
  }

  /**
   * Get all available templates
   */
  static getAllTemplates(): DocumentTemplate[] {
    return [
      this.getCorporateLegalTemplate(),
      this.getModernBusinessTemplate(),
      this.getFinancialServicesTemplate()
    ];
  }

  /**
   * Get template by name
   */
  static getTemplateByName(name: string): DocumentTemplate | null {
    const templates = this.getAllTemplates();
    return templates.find(template => template.name === name) || null;
  }
}
