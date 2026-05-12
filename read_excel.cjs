const xlsx = require('xlsx');

const filePath = 'c:\\\\Users\\\\alkan\\\\SynologyDrive\\\\Lab\\\\hayat\\\\fin\\\\tiker help.xlsx';

try {
  const workbook = xlsx.readFile(filePath);
  const worksheet = workbook.Sheets[workbook.SheetNames[0]];
  const data = xlsx.utils.sheet_to_json(worksheet, { header: 1 });
  console.log(JSON.stringify(data.slice(0, 50), null, 2));
} catch (error) {
  console.error("Error reading excel file:", error.message);
}
