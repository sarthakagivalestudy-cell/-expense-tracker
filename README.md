# Expense Tracker

A simple, personal expense tracker that runs entirely in the browser. Add income and expenses, track your monthly budget, and see where your money goes, with no sign-up and no server.

Built with plain HTML5, CSS3, and vanilla JavaScript. Data is stored in the browser's `localStorage`.

## Features

- **Dashboard:** total balance, total income, total expenses, and remaining monthly budget.
- **Add transactions:** title, amount, type (income or expense), category, date, and an optional description. All required fields are validated.
- **Edit and delete:** editing updates the existing record. Deleting asks for confirmation and updates every total immediately.
- **Transaction history:** search by name, filter by category or type, and sort newest or oldest first.
- **Monthly summary:** income, expenses, and net savings for any month, plus a category-wise expense breakdown with progress bars.
- **Monthly budget:** set a budget, see what's left, and get a warning at 80% of the budget and an alert when you go over.
- **Persistent data:** transactions and budget survive a page refresh.
- **Responsive:** works on desktop, tablet, and mobile.

## Getting Started

No installation or build step is needed.

1. Clone the repository:

   ```bash
   git clone https://github.com/<your-username>/expense-tracker.git
   ```

2. Open the project folder and double-click `index.html`, or drag it into your browser.

## Project Structure

```
expense-tracker/
├── index.html   # Page layout and forms
├── style.css    # Styles and responsive layout
├── script.js    # Logic: validation, storage, calculations, rendering
└── README.md
```

## How It Works

- **Storage:** transactions are saved under `expenseTracker.transactions` and the budget under `expenseTracker.budget` in `localStorage`.
- **Calculations:** totals are recalculated from the stored transactions on every change, so the dashboard, history, and summary always agree.
- **Currency:** amounts are displayed in Indian Rupees (₹). To change this, edit the `currency` option in `money()` in `script.js`.
- **Categories:** Food, Transportation, Education, Shopping, Entertainment, Bills, Healthcare, and Other. To add or rename one, edit the `CATEGORIES` object in `script.js`.

## Limitations

- Data lives in the browser where it was entered. Clearing site data or switching browsers removes it.
- Data doesn't sync between devices, and there is no export or import yet.
- Only one currency is supported.

## Browser Support

Any modern browser: Chrome, Edge, Firefox, Safari.

## License

Add a license of your choice here, for example MIT.
