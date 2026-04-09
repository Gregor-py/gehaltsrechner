import { ChangeEvent, useEffect, useState } from "react";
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

type GrossInputField = "monthlyGross" | "yearlyGross" | "hourlyGross";
type CalculatorTab = "fromGross" | "fromNet";

interface TargetNetFormState {
  desiredMonthlyNet: string;
  expectedHourlyGross: string;
}

interface TableColumnVisibility {
  monthlyGross: boolean;
  monthlyNet: boolean;
  specialPaymentNet: boolean;
  hourlyNet: boolean;
  yearlyGross: boolean;
  yearlyNet: boolean;
}

const DEFAULT_WEEKLY_HOURS = 38.5;
const STORAGE_KEY = "gehaltsrechner-calculator-state";
const INPUT_LIMITS = {
  monthlyGross: { min: 0, max: 15000, step: 50 },
  yearlyGross: { min: 0, max: 210000, step: 500 },
  hourlyGross: { min: 0, max: 100, step: 0.5 },
  weeklyHours: { min: 0, max: 40, step: 0.5 },
  desiredMonthlyNet: { min: 0, max: 10000, step: 50 },
  expectedHourlyGross: { min: 0, max: 100, step: 0.5 },
} as const;

function toInputString(value: number): string {
  return Number.isFinite(value) ? String(value) : "";
}

function toSliderValue(rawValue: string, fallback: number, min: number, max: number): number {
  const numericValue = Number(rawValue);

  if (!Number.isFinite(numericValue)) {
    return fallback;
  }

  return Math.min(Math.max(numericValue, min), max);
}

function buildWeeklyHoursRows(hourlyGross: number) {
  return Array.from({ length: 31 }, (_, index) => {
    const weeklyHours = index + 10;
    return {
      weeklyHours,
      result: netSalaryService.calculateFromCompensation({
        hourlyGross,
        weeklyHours,
      }),
    };
  });
}

export default function AppCalculator() {
  const initialValues = netSalaryService.normalizeCompensationInput({
    monthlyGross: 3000,
    weeklyHours: DEFAULT_WEEKLY_HOURS,
  });

  const [form, setForm] = useState<FormState>(() => {
    if (typeof window === "undefined") {
      return {
        monthlyGross: toInputString(initialValues.monthlyGross),
        yearlyGross: toInputString(initialValues.yearlyGross),
        hourlyGross: toInputString(initialValues.hourlyGross),
        weeklyHours: toInputString(initialValues.weeklyHours),
      };
    }

    const storedState = window.localStorage.getItem(STORAGE_KEY);

    if (!storedState) {
      return {
        monthlyGross: toInputString(initialValues.monthlyGross),
        yearlyGross: toInputString(initialValues.yearlyGross),
        hourlyGross: toInputString(initialValues.hourlyGross),
        weeklyHours: toInputString(initialValues.weeklyHours),
      };
    }

    try {
      const parsedState = JSON.parse(storedState) as {
        form?: FormState;
      };

      return parsedState.form ?? {
        monthlyGross: toInputString(initialValues.monthlyGross),
        yearlyGross: toInputString(initialValues.yearlyGross),
        hourlyGross: toInputString(initialValues.hourlyGross),
        weeklyHours: toInputString(initialValues.weeklyHours),
      };
    } catch {
      return {
        monthlyGross: toInputString(initialValues.monthlyGross),
        yearlyGross: toInputString(initialValues.yearlyGross),
        hourlyGross: toInputString(initialValues.hourlyGross),
        weeklyHours: toInputString(initialValues.weeklyHours),
      };
    }
  });
  const [activeGrossField, setActiveGrossField] = useState<GrossInputField>(() => {
    if (typeof window === "undefined") {
      return "monthlyGross";
    }

    const storedState = window.localStorage.getItem(STORAGE_KEY);

    if (!storedState) {
      return "monthlyGross";
    }

    try {
      const parsedState = JSON.parse(storedState) as {
        activeGrossField?: GrossInputField;
      };

      return parsedState.activeGrossField ?? "monthlyGross";
    } catch {
      return "monthlyGross";
    }
  });
  const [activeTab, setActiveTab] = useState<CalculatorTab>(() => {
    if (typeof window === "undefined") {
      return "fromGross";
    }

    const storedState = window.localStorage.getItem(STORAGE_KEY);

    if (!storedState) {
      return "fromGross";
    }

    try {
      const parsedState = JSON.parse(storedState) as {
        activeTab?: CalculatorTab;
      };

      return parsedState.activeTab ?? "fromGross";
    } catch {
      return "fromGross";
    }
  });
  const [targetNetForm, setTargetNetForm] = useState<TargetNetFormState>(() => {
    if (typeof window === "undefined") {
      return {
        desiredMonthlyNet: "2200",
        expectedHourlyGross: toInputString(initialValues.hourlyGross),
      };
    }

    const storedState = window.localStorage.getItem(STORAGE_KEY);

    if (!storedState) {
      return {
        desiredMonthlyNet: "2200",
        expectedHourlyGross: toInputString(initialValues.hourlyGross),
      };
    }

    try {
      const parsedState = JSON.parse(storedState) as {
        targetNetForm?: TargetNetFormState;
      };

      return (
        parsedState.targetNetForm ?? {
          desiredMonthlyNet: "2200",
          expectedHourlyGross: toInputString(initialValues.hourlyGross),
        }
      );
    } catch {
      return {
        desiredMonthlyNet: "2200",
        expectedHourlyGross: toInputString(initialValues.hourlyGross),
      };
    }
  });
  const [tableColumns, setTableColumns] = useState<TableColumnVisibility>(() => {
    if (typeof window === "undefined") {
      return {
        monthlyGross: true,
        monthlyNet: true,
        specialPaymentNet: true,
        hourlyNet: true,
        yearlyGross: true,
        yearlyNet: true,
      };
    }

    const storedState = window.localStorage.getItem(STORAGE_KEY);

    if (!storedState) {
      return {
        monthlyGross: true,
        monthlyNet: true,
        specialPaymentNet: true,
        hourlyNet: true,
        yearlyGross: true,
        yearlyNet: true,
      };
    }

    try {
      const parsedState = JSON.parse(storedState) as {
        tableColumns?: TableColumnVisibility;
      };

      return (
        parsedState.tableColumns ?? {
          monthlyGross: true,
          monthlyNet: true,
          specialPaymentNet: true,
          hourlyNet: true,
          yearlyGross: true,
          yearlyNet: true,
        }
      );
    } catch {
      return {
        monthlyGross: true,
        monthlyNet: true,
        specialPaymentNet: true,
        hourlyNet: true,
        yearlyGross: true,
        yearlyNet: true,
      };
    }
  });

  const getActiveInput = (
    source: GrossInputField,
    rawValue: string,
    weeklyHoursRaw: string,
  ): CompensationInput => {
    const input: CompensationInput = {
      weeklyHours: Number(weeklyHoursRaw),
    };

    if (source === "monthlyGross") {
      input.monthlyGross = Number(rawValue);
    } else if (source === "yearlyGross") {
      input.yearlyGross = Number(rawValue);
    } else {
      input.hourlyGross = Number(rawValue);
    }

    return input;
  };

  const result = netSalaryService.calculateFromCompensation(
    getActiveInput(activeGrossField, form[activeGrossField], form.weeklyHours),
  );
  const weeklyHoursRows = buildWeeklyHoursRows(result.input.hourlyGross);
  const targetNetResult = netSalaryService.calculateFromTargetMonthlyNet({
    monthlyNet: Number(targetNetForm.desiredMonthlyNet),
    expectedHourlyGross: Number(targetNetForm.expectedHourlyGross),
  });
  const expectedHourlyGrossValue = Number(targetNetForm.expectedHourlyGross) || 0;
  const hourlyGrossDifference = targetNetResult.input.hourlyGross - expectedHourlyGrossValue;

  const syncFrom = (
    source: "monthlyGross" | "yearlyGross" | "hourlyGross" | "weeklyHours",
    rawValue: string,
  ) => {
    const effectiveSource =
      source === "weeklyHours" ? activeGrossField : (source as GrossInputField);
    const sourceValue =
      source === "weeklyHours" ? form[activeGrossField] : rawValue;
    const weeklyHoursValue =
      source === "weeklyHours" ? rawValue : form.weeklyHours;

    const input = getActiveInput(effectiveSource, sourceValue, weeklyHoursValue);

    const normalized = netSalaryService.normalizeCompensationInput(input);

    setForm({
      monthlyGross: toInputString(normalized.monthlyGross),
      yearlyGross: toInputString(normalized.yearlyGross),
      hourlyGross: toInputString(normalized.hourlyGross),
      weeklyHours:
        source === "weeklyHours" ? rawValue : toInputString(normalized.weeklyHours),
    });
  };

  const handleChange =
    (field: "monthlyGross" | "yearlyGross" | "hourlyGross" | "weeklyHours") =>
    (event: ChangeEvent<HTMLInputElement>) => {
      syncFrom(field, event.target.value);
    };

  const handleGrossSourceChange =
    (field: GrossInputField) => (event: ChangeEvent<HTMLInputElement>) => {
      if (!event.target.checked) {
        return;
      }

      setActiveGrossField(field);
      syncFrom(field, form[field]);
    };

  const handleTargetNetChange =
    (field: keyof TargetNetFormState) => (event: ChangeEvent<HTMLInputElement>) => {
      setTargetNetForm((current) => ({
        ...current,
        [field]: event.target.value,
      }));
    };

  const handleTableColumnToggle =
    (field: keyof TableColumnVisibility) => (event: ChangeEvent<HTMLInputElement>) => {
      setTableColumns((current) => ({
        ...current,
        [field]: event.target.checked,
      }));
    };

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEY,
        JSON.stringify({
          form,
          activeGrossField,
          activeTab,
          targetNetForm,
          tableColumns,
        }),
      );
  }, [form, activeGrossField, activeTab, targetNetForm, tableColumns]);

  return (
    <main className="app-shell">
      <section className="calculator-card">
        <h1>Gehaltsrechner</h1>
        <p className="subtitle">
          Wechsle zwischen der Berechnung aus Bruttowerten und der Rueckrechnung
          vom gewuenschten Monatsnetto auf das notwendige Brutto.
        </p>

        <div className="tabs-row">
          <button
            className={`tab-button ${activeTab === "fromGross" ? "active" : ""}`}
            type="button"
            onClick={() => setActiveTab("fromGross")}
          >
            Aus Brutto
          </button>
          <button
            className={`tab-button ${activeTab === "fromNet" ? "active" : ""}`}
            type="button"
            onClick={() => setActiveTab("fromNet")}
          >
            Aus Ziel-Netto
          </button>
        </div>

        {activeTab === "fromGross" ? (
          <>
            <div className="section-card">
              <h2>Aus Brutto</h2>
              <div className="fields-grid">
                <label
                  className={`input-block ${activeGrossField === "monthlyGross" ? "active" : ""}`}
                  htmlFor="monthly-gross"
                >
                  <span className="block-header">
                    <span className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={activeGrossField === "monthlyGross"}
                        onChange={handleGrossSourceChange("monthlyGross")}
                      />
                      <span className="field-label">Bruttomonatsgehalt</span>
                    </span>
                    <span className="block-hint">
                      Verwende das monatliche Bruttogehalt als Eingabewert.
                    </span>
                  </span>
                  <input
                    id="monthly-gross"
                    className="field-input"
                    type="number"
                    min={INPUT_LIMITS.monthlyGross.min}
                    max={INPUT_LIMITS.monthlyGross.max}
                    step="0.01"
                    value={form.monthlyGross}
                    onChange={handleChange("monthlyGross")}
                    disabled={activeGrossField !== "monthlyGross"}
                  />
                  <input
                    className="field-slider"
                    type="range"
                    min={INPUT_LIMITS.monthlyGross.min}
                    max={INPUT_LIMITS.monthlyGross.max}
                    step={INPUT_LIMITS.monthlyGross.step}
                    value={toSliderValue(
                      form.monthlyGross,
                      0,
                      INPUT_LIMITS.monthlyGross.min,
                      INPUT_LIMITS.monthlyGross.max,
                    )}
                    onChange={handleChange("monthlyGross")}
                    disabled={activeGrossField !== "monthlyGross"}
                  />
                </label>

                <label
                  className={`input-block ${activeGrossField === "yearlyGross" ? "active" : ""}`}
                  htmlFor="yearly-gross"
                >
                  <span className="block-header">
                    <span className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={activeGrossField === "yearlyGross"}
                        onChange={handleGrossSourceChange("yearlyGross")}
                      />
                      <span className="field-label">Bruttojahresgehalt</span>
                    </span>
                    <span className="block-hint">
                      Verwende das Jahresbrutto inklusive 13. und 14. Gehalt.
                    </span>
                  </span>
                  <input
                    id="yearly-gross"
                    className="field-input"
                    type="number"
                    min={INPUT_LIMITS.yearlyGross.min}
                    max={INPUT_LIMITS.yearlyGross.max}
                    step="0.01"
                    value={form.yearlyGross}
                    onChange={handleChange("yearlyGross")}
                    disabled={activeGrossField !== "yearlyGross"}
                  />
                  <input
                    className="field-slider"
                    type="range"
                    min={INPUT_LIMITS.yearlyGross.min}
                    max={INPUT_LIMITS.yearlyGross.max}
                    step={INPUT_LIMITS.yearlyGross.step}
                    value={toSliderValue(
                      form.yearlyGross,
                      0,
                      INPUT_LIMITS.yearlyGross.min,
                      INPUT_LIMITS.yearlyGross.max,
                    )}
                    onChange={handleChange("yearlyGross")}
                    disabled={activeGrossField !== "yearlyGross"}
                  />
                </label>

                <label
                  className={`input-block ${activeGrossField === "hourlyGross" ? "active" : ""}`}
                  htmlFor="hourly-gross"
                >
                    <span className="block-header">
                      <span className="checkbox-row">
                        <input
                          type="checkbox"
                          checked={activeGrossField === "hourlyGross"}
                          onChange={handleGrossSourceChange("hourlyGross")}
                      />
                      <span className="field-label">Bruttostundenlohn</span>
                      </span>
                      <span className="block-hint">
                      Verwende den Bruttostundenlohn als Eingabewert.
                      </span>
                    </span>
                  <input
                    id="hourly-gross"
                    className="field-input"
                    type="number"
                    min={INPUT_LIMITS.hourlyGross.min}
                    max={INPUT_LIMITS.hourlyGross.max}
                    step="0.01"
                    value={form.hourlyGross}
                    onChange={handleChange("hourlyGross")}
                    disabled={activeGrossField !== "hourlyGross"}
                  />
                  <input
                    className="field-slider"
                    type="range"
                    min={INPUT_LIMITS.hourlyGross.min}
                    max={INPUT_LIMITS.hourlyGross.max}
                    step={INPUT_LIMITS.hourlyGross.step}
                    value={toSliderValue(
                      form.hourlyGross,
                      0,
                      INPUT_LIMITS.hourlyGross.min,
                      INPUT_LIMITS.hourlyGross.max,
                    )}
                    onChange={handleChange("hourlyGross")}
                    disabled={activeGrossField !== "hourlyGross"}
                  />
                </label>
              </div>

              <div className="hours-block">
                <label className="input-block active" htmlFor="weekly-hours">
                  <span className="block-header">
                    <span className="field-label">Wochenstunden</span>
                    <span className="block-hint">
                      Gemeinsame Eingabe fuer alle drei Brutto-Varianten.
                    </span>
                  </span>
                  <input
                    id="weekly-hours"
                    className="field-input"
                    type="number"
                    min={INPUT_LIMITS.weeklyHours.min}
                    max={INPUT_LIMITS.weeklyHours.max}
                    step="0.5"
                    value={form.weeklyHours}
                    onChange={handleChange("weeklyHours")}
                  />
                  <input
                    className="field-slider"
                    type="range"
                    min={INPUT_LIMITS.weeklyHours.min}
                    max={INPUT_LIMITS.weeklyHours.max}
                    step={INPUT_LIMITS.weeklyHours.step}
                    value={toSliderValue(
                      form.weeklyHours,
                      DEFAULT_WEEKLY_HOURS,
                      INPUT_LIMITS.weeklyHours.min,
                      INPUT_LIMITS.weeklyHours.max,
                    )}
                    onChange={handleChange("weeklyHours")}
                  />
                </label>
              </div>
            </div>

            <div className="sync-note">
              <strong>Logik:</strong> Jahresbrutto = Monatsbrutto x 14 und
              Stundensatz = Monatsbrutto / durchschnittliche Monatsstunden.
            </div>

            <div className="result-grid">
              <div className="result-item">
                <span className="result-label">Monatsnetto</span>
                <strong>{netSalaryService.formatEuro(result.monthlyNet)}</strong>
              </div>
              <div className="result-item">
                <span className="result-label">Jahresbrutto inkl. 13./14.</span>
                <strong>
                  {netSalaryService.formatEuro(result.yearlyGrossIncludingSpecialPayments)}
                </strong>
              </div>
              <div className="result-item">
                <span className="result-label">Jahresnetto inkl. 13./14.</span>
                <strong>
                  {netSalaryService.formatEuro(result.yearlyNetIncludingSpecialPayments)}
                </strong>
              </div>
              <div className="result-item">
                <span className="result-label">Netto pro Stunde</span>
                <strong>{netSalaryService.formatEuro(result.monthlyNetPerHour)}</strong>
              </div>
            </div>

            <div className="table-card">
              <h2>Wochenstunden-Tabelle</h2>
              <p className="table-note">
                Auf Basis des aktuellen Bruttostundenlohns zeigt diese Tabelle,
                wie sich Gehalt und Netto zwischen 10 und 40 Wochenstunden
                veraendern.
              </p>
              <div className="column-toggles">
                <label className="toggle-chip">
                  <input
                    type="checkbox"
                    checked={tableColumns.monthlyGross}
                    onChange={handleTableColumnToggle("monthlyGross")}
                  />
                  <span>Bruttomonat</span>
                </label>
                <label className="toggle-chip">
                  <input
                    type="checkbox"
                    checked={tableColumns.monthlyNet}
                    onChange={handleTableColumnToggle("monthlyNet")}
                  />
                  <span>Monatsnetto</span>
                </label>
                <label className="toggle-chip">
                  <input
                    type="checkbox"
                    checked={tableColumns.specialPaymentNet}
                    onChange={handleTableColumnToggle("specialPaymentNet")}
                  />
                  <span>13. / 14. Netto</span>
                </label>
                <label className="toggle-chip">
                  <input
                    type="checkbox"
                    checked={tableColumns.hourlyNet}
                    onChange={handleTableColumnToggle("hourlyNet")}
                  />
                  <span>Stundennetto</span>
                </label>
                <label className="toggle-chip">
                  <input
                    type="checkbox"
                    checked={tableColumns.yearlyGross}
                    onChange={handleTableColumnToggle("yearlyGross")}
                  />
                  <span>Jahresbrutto</span>
                </label>
                <label className="toggle-chip">
                  <input
                    type="checkbox"
                    checked={tableColumns.yearlyNet}
                    onChange={handleTableColumnToggle("yearlyNet")}
                  />
                  <span>Jahresnetto</span>
                </label>
              </div>
              <div className="table-scroll">
                <table className="hours-table">
                  <thead>
                    <tr>
                      <th className="hours-column">Stunden</th>
                      {tableColumns.monthlyGross ? <th>Bruttomonat</th> : null}
                      {tableColumns.monthlyNet ? <th>Monatsnetto</th> : null}
                      {tableColumns.specialPaymentNet ? <th>13. / 14. Netto</th> : null}
                      {tableColumns.hourlyNet ? <th>Stundennetto</th> : null}
                      {tableColumns.yearlyGross ? <th>Jahresbrutto</th> : null}
                      {tableColumns.yearlyNet ? <th>Jahresnetto</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {weeklyHoursRows.map(({ weeklyHours, result: rowResult }) => (
                      <tr
                        key={weeklyHours}
                        className={
                          Math.round(rowResult.input.weeklyHours) ===
                          Math.round(result.input.weeklyHours)
                            ? "active-row"
                            : ""
                        }
                      >
                        <td className="hours-column">{weeklyHours}</td>
                        {tableColumns.monthlyGross ? (
                          <td>{netSalaryService.formatEuroRounded(rowResult.input.monthlyGross)}</td>
                        ) : null}
                        {tableColumns.monthlyNet ? (
                          <td>{netSalaryService.formatEuroRounded(rowResult.monthlyNet)}</td>
                        ) : null}
                        {tableColumns.specialPaymentNet ? (
                          <td>
                            {netSalaryService.formatEuroRounded(
                              rowResult.specialPaymentsYearly.netTotal / 2,
                            )}
                          </td>
                        ) : null}
                        {tableColumns.hourlyNet ? (
                          <td>{netSalaryService.formatEuroPlain(rowResult.monthlyNetPerHour)}</td>
                        ) : null}
                        {tableColumns.yearlyGross ? (
                          <td>{netSalaryService.formatEuroRounded(rowResult.input.yearlyGross)}</td>
                        ) : null}
                        {tableColumns.yearlyNet ? (
                          <td>
                            {netSalaryService.formatEuroRounded(
                              rowResult.yearlyNetIncludingSpecialPayments,
                            )}
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <pre className="service-output">{JSON.stringify(result, null, 2)}</pre>
          </>
        ) : (
          <>
            <div className="section-card">
              <h2>Aus Ziel-Netto</h2>
              <div className="fields-grid target-grid">
                <label className="input-block active" htmlFor="desired-monthly-net">
                  <span className="block-header">
                    <span className="field-label">Gewuenschtes Monatsnetto</span>
                    <span className="block-hint">
                      Gib das Monatsnetto ein, das du erhalten moechtest.
                    </span>
                  </span>
                  <input
                    id="desired-monthly-net"
                    className="field-input"
                    type="number"
                    min={INPUT_LIMITS.desiredMonthlyNet.min}
                    max={INPUT_LIMITS.desiredMonthlyNet.max}
                    step="0.01"
                    value={targetNetForm.desiredMonthlyNet}
                    onChange={handleTargetNetChange("desiredMonthlyNet")}
                  />
                  <input
                    className="field-slider"
                    type="range"
                    min={INPUT_LIMITS.desiredMonthlyNet.min}
                    max={INPUT_LIMITS.desiredMonthlyNet.max}
                    step={INPUT_LIMITS.desiredMonthlyNet.step}
                    value={toSliderValue(
                      targetNetForm.desiredMonthlyNet,
                      2200,
                      INPUT_LIMITS.desiredMonthlyNet.min,
                      INPUT_LIMITS.desiredMonthlyNet.max,
                    )}
                    onChange={handleTargetNetChange("desiredMonthlyNet")}
                  />
                </label>

                <label className="input-block active" htmlFor="expected-hourly-gross">
                  <span className="block-header">
                    <span className="field-label">Erwarteter Bruttostundenlohn</span>
                    <span className="block-hint">
                      Vergleichswert fuer den benoetigten Bruttostundenlohn.
                    </span>
                  </span>
                  <input
                    id="expected-hourly-gross"
                    className="field-input"
                    type="number"
                    min={INPUT_LIMITS.expectedHourlyGross.min}
                    max={INPUT_LIMITS.expectedHourlyGross.max}
                    step="0.01"
                    value={targetNetForm.expectedHourlyGross}
                    onChange={handleTargetNetChange("expectedHourlyGross")}
                  />
                  <input
                    className="field-slider"
                    type="range"
                    min={INPUT_LIMITS.expectedHourlyGross.min}
                    max={INPUT_LIMITS.expectedHourlyGross.max}
                    step={INPUT_LIMITS.expectedHourlyGross.step}
                    value={toSliderValue(
                      targetNetForm.expectedHourlyGross,
                      initialValues.hourlyGross,
                      INPUT_LIMITS.expectedHourlyGross.min,
                      INPUT_LIMITS.expectedHourlyGross.max,
                    )}
                    onChange={handleTargetNetChange("expectedHourlyGross")}
                  />
                </label>

              </div>
            </div>

            <div className="result-grid">
              <div className="result-item">
                <span className="result-label">Benoetigtes Bruttomonatsgehalt</span>
                <strong>{netSalaryService.formatEuro(targetNetResult.input.monthlyGross)}</strong>
              </div>
              <div className="result-item">
                <span className="result-label">Benoetigtes Bruttojahresgehalt</span>
                <strong>{netSalaryService.formatEuro(targetNetResult.input.yearlyGross)}</strong>
              </div>
              <div className="result-item">
                <span className="result-label">Abweichung Stundensatz</span>
                <strong>{netSalaryService.formatEuro(hourlyGrossDifference)}</strong>
              </div>
              <div className="result-item">
                <span className="result-label">Berechnete Wochenstunden</span>
                <strong>{netSalaryService.formatHours(targetNetResult.input.weeklyHours)}</strong>
              </div>
            </div>

            <div className="comparison-note">
              Erwarteter Bruttostundenlohn:{" "}
              <strong>{netSalaryService.formatEuro(expectedHourlyGrossValue)}</strong>
              {" | "}Berechneter Bruttostundenlohn:{" "}
              <strong>{netSalaryService.formatEuro(targetNetResult.input.hourlyGross)}</strong>
              {" | "}Abweichung:{" "}
              <strong>{netSalaryService.formatEuro(hourlyGrossDifference)}</strong>
              {" | "}Berechnete Wochenstunden:{" "}
              <strong>{netSalaryService.formatHours(targetNetResult.input.weeklyHours)}</strong>
            </div>

            <pre className="service-output">
              {JSON.stringify(targetNetResult, null, 2)}
            </pre>
          </>
        )}
      </section>
    </main>
  );
}
