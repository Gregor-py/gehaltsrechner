import { ChangeEvent, useState } from "react";
import {
  CompensationInput,
  netSalaryService,
} from "./services/NetSalaryService";
import "./styles.css";

interface FormState {
  monthlyGross: string;
  yearlyGross: string;
  hourlyGross: string;
  weeklyHours: string;
}

const DEFAULT_WEEKLY_HOURS = 38.5;

function toInputString(value: number): string {
  return Number.isFinite(value) ? String(value) : "";
}

export default function App() {
  const initialValues = netSalaryService.normalizeCompensationInput({
    monthlyGross: 3000,
    weeklyHours: DEFAULT_WEEKLY_HOURS,
  });

  const [form, setForm] = useState<FormState>({
    monthlyGross: toInputString(initialValues.monthlyGross),
    yearlyGross: toInputString(initialValues.yearlyGross),
    hourlyGross: toInputString(initialValues.hourlyGross),
    weeklyHours: toInputString(initialValues.weeklyHours),
  });

  const result = netSalaryService.calculateFromCompensation({
    monthlyGross: Number(form.monthlyGross),
    weeklyHours: Number(form.weeklyHours),
  });

  const syncFrom = (
    source: "monthlyGross" | "yearlyGross" | "hourlyGross" | "weeklyHours",
    rawValue: string,
  ) => {
    const nextWeeklyHours =
      source === "weeklyHours" ? Number(rawValue) : Number(form.weeklyHours);

    let input: CompensationInput = {
      weeklyHours: nextWeeklyHours,
    };

    if (source === "monthlyGross") {
      input = { ...input, monthlyGross: Number(rawValue) };
    } else if (source === "yearlyGross") {
      input = { ...input, yearlyGross: Number(rawValue) };
    } else if (source === "hourlyGross") {
      input = { ...input, hourlyGross: Number(rawValue) };
    } else {
      input = {
        ...input,
        monthlyGross: Number(form.monthlyGross),
      };
    }

    const normalized = netSalaryService.normalizeCompensationInput(input);

    setForm({
      monthlyGross:
        source === "monthlyGross" ? rawValue : toInputString(normalized.monthlyGross),
      yearlyGross:
        source === "yearlyGross" ? rawValue : toInputString(normalized.yearlyGross),
      hourlyGross:
        source === "hourlyGross" ? rawValue : toInputString(normalized.hourlyGross),
      weeklyHours:
        source === "weeklyHours" ? rawValue : toInputString(normalized.weeklyHours),
    });
  };

  const handleChange =
    (field: "monthlyGross" | "yearlyGross" | "hourlyGross" | "weeklyHours") =>
    (event: ChangeEvent<HTMLInputElement>) => {
      syncFrom(field, event.target.value);
    };

  return (
    <main className="app-shell">
      <section className="calculator-card">
        <h1>Net Salary Service</h1>
        <p className="subtitle">
          Monthly gross, yearly gross, hourly gross, and weekly hours stay in
          sync automatically.
        </p>

        <div className="fields-grid">
          <label className="field-group" htmlFor="monthly-gross">
            <span className="field-label">Bruttomonatsgehalt</span>
            <input
              id="monthly-gross"
              className="field-input"
              type="number"
              min="0"
              step="0.01"
              value={form.monthlyGross}
              onChange={handleChange("monthlyGross")}
            />
          </label>

          <label className="field-group" htmlFor="yearly-gross">
            <span className="field-label">Bruttojahresgehalt</span>
            <input
              id="yearly-gross"
              className="field-input"
              type="number"
              min="0"
              step="0.01"
              value={form.yearlyGross}
              onChange={handleChange("yearlyGross")}
            />
          </label>

          <label className="field-group" htmlFor="hourly-gross">
            <span className="field-label">Bruttostundenlohn</span>
            <input
              id="hourly-gross"
              className="field-input"
              type="number"
              min="0"
              step="0.01"
              value={form.hourlyGross}
              onChange={handleChange("hourlyGross")}
            />
          </label>

          <label className="field-group" htmlFor="weekly-hours">
            <span className="field-label">Wochenstunden</span>
            <input
              id="weekly-hours"
              className="field-input"
              type="number"
              min="0"
              step="0.5"
              value={form.weeklyHours}
              onChange={handleChange("weeklyHours")}
            />
          </label>
        </div>

        <div className="sync-note">
          <strong>Sync logic:</strong> Jahresbrutto = Monatsbrutto x 14, and
          Stundenlohn = Monatsbrutto / durchschnittliche Monatsstunden.
        </div>

        <div className="result-grid">
          <div className="result-item">
            <span className="result-label">Monthly net</span>
            <strong>{netSalaryService.formatEuro(result.monthlyNet)}</strong>
          </div>
          <div className="result-item">
            <span className="result-label">Yearly gross incl. 13th/14th</span>
            <strong>
              {netSalaryService.formatEuro(result.yearlyGrossIncludingSpecialPayments)}
            </strong>
          </div>
          <div className="result-item">
            <span className="result-label">Yearly net incl. 13th/14th</span>
            <strong>
              {netSalaryService.formatEuro(result.yearlyNetIncludingSpecialPayments)}
            </strong>
          </div>
          <div className="result-item">
            <span className="result-label">Net per worked hour</span>
            <strong>{netSalaryService.formatEuro(result.monthlyNetPerHour)}</strong>
          </div>
        </div>

        <pre className="service-output">{JSON.stringify(result, null, 2)}</pre>
      </section>
    </main>
  );
}
