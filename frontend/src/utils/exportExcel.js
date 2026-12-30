import ExcelJS from 'exceljs';

export async function exportExcel(sheets, filename) {
  const workbook = new ExcelJS.Workbook();

  for (const sheet of sheets) {
    const worksheet = workbook.addWorksheet(sheet.name);
    const rows = sheet.rows || [];

    if (rows.length > 0) {
      const headers = Object.keys(rows[0]);

      worksheet.columns = headers.map((header, index) => ({
        header,
        key: header,
        width: sheet.widths?.[index] || Math.max(header.length + 2, 14),
      }));

      worksheet.addRows(rows);
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();

  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}
