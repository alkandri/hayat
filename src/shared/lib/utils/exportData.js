export function generateCSV(financialData) {
  const rows = [];
  rows.push(["Category", "Item", "Value"]);

  // Income
  const income = financialData?.incomeStatement?.income || {};
  Object.keys(income).forEach(k => {
    if (income[k]) rows.push(["Income", k, income[k]]);
  });

  // Expenses
  const expenses = financialData?.incomeStatement?.expenses || {};
  Object.keys(expenses).forEach(k => {
    if (expenses[k]) rows.push(["Expense", k, expenses[k]]);
  });

  // Assets
  const assets = financialData?.balanceSheet?.assets || {};
  Object.keys(assets).forEach(k => {
    if (assets[k]) rows.push(["Asset", k, assets[k]]);
  });

  // Liabilities
  const liabilities = financialData?.balanceSheet?.liabilities || {};
  Object.keys(liabilities).forEach(k => {
    if (liabilities[k]) rows.push(["Liability", k, liabilities[k]]);
  });

  const csvContent = "data:text/csv;charset=utf-8,\uFEFF" 
      + rows.map(e => e.join(",")).join("\n");
      
  return encodeURI(csvContent);
}

export function downloadCSVBackup(financialData) {
  const csvUrl = generateCSV(financialData);
  const a = document.createElement('a');
  a.setAttribute('href', csvUrl);
  a.setAttribute('download', `hayat_backup_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
