
import { jsPDF } from "jspdf";

export const createColoringBookPDF = async (childName: string, theme: string, images: string[], coverColor: string): Promise<void> => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // COVER PAGE
  // Convert hex to RGB roughly for fill
  const hexToRgb = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return { r, g, b };
  };
  
  const rgb = hexToRgb(coverColor);
  doc.setFillColor(rgb.r, rgb.g, rgb.b);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');
  
  // Decorative circle in center
  doc.setFillColor(255, 255, 255, 0.8);
  doc.circle(pageWidth / 2, 110, 70, 'F');

  doc.setTextColor(40, 40, 40);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(35);
  doc.text(`${childName}'s`, pageWidth / 2, 95, { align: 'center' });
  
  doc.setFontSize(45);
  doc.text("Magic Book", pageWidth / 2, 120, { align: 'center' });
  
  doc.setFontSize(18);
  doc.setFont("helvetica", "italic");
  doc.text(`Theme: ${theme}`, pageWidth / 2, 145, { align: 'center' });

  // Border
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(5);
  doc.rect(10, 10, pageWidth - 20, pageHeight - 20);

  // PAGES
  for (const [index, imgData] of images.entries()) {
    doc.addPage();
    
    // Header
    doc.setTextColor(150, 150, 150);
    doc.setFontSize(10);
    doc.text(`${childName}'s Special Coloring Book`, pageWidth / 2, 10, { align: 'center' });
    
    const imgSize = 190;
    const x = (pageWidth - imgSize) / 2;
    const y = (pageHeight - imgSize) / 2;
    
    doc.addImage(imgData, 'PNG', x, y, imgSize, imgSize);
    
    // Simple Frame
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.2);
    doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
    
    doc.text(`Page ${index + 1}`, pageWidth - 15, pageHeight - 10, { align: 'right' });
  }

  doc.save(`${childName}_Magic_Coloring_Book.pdf`);
};
