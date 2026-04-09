export interface TaxBracket {
  upTo: number;
  rate: number;
}

export interface UnemploymentInsuranceBand {
  upTo: number;
  rate: number;
}

export interface AustriaPayrollRules {
  state: string;
  marginalEmploymentLimitMonthly: number;
  maxContributionBaseMonthly: number;
  employeeExpenseAllowanceYearly: number;
  trafficTaxCreditYearly: number;
  socialInsurance: {
    health: number;
    pension: number;
    chamberOfLabour: number;
    housingContributionOutsideVienna: number;
  };
  unemploymentInsurance: UnemploymentInsuranceBand[];
  taxBrackets: TaxBracket[];
}

export interface NetSalaryInput {
  /**
   * Regular monthly gross salary in EUR.
   *
   * Example: if the employee earns 3,000 EUR gross per month, pass `3000`.
   * This is not a yearly salary value.
   */
  monthlyGross: number;
}

export interface CompensationInput {
  /**
   * Regular gross salary for one normal month in EUR.
   * This excludes the 13th and 14th salary as separate payments.
   */
  monthlyGross?: number;
  /**
   * Gross salary for the full year in EUR, including the usual Austrian
   * 13th and 14th salary.
   */
  yearlyGross?: number;
  /**
   * Gross hourly wage in EUR.
   */
  hourlyGross?: number;
  /**
   * Contracted weekly working hours.
   */
  weeklyHours: number;
}

export interface NormalizedCompensationInput {
  monthlyGross: number;
  yearlyGross: number;
  hourlyGross: number;
  weeklyHours: number;
  averageMonthlyHours: number;
}

export interface NetSalaryResult {
  input: {
    monthlyGross: number;
    yearlyGross: number;
    hourlyGross: number;
    weeklyHours: number;
    averageMonthlyHours: number;
    state: string;
  };
  assumptions: {
    year: number;
    regularSalaryRunsPerYear: number;
    includesSpecialPayments: boolean;
    includesSocialInsuranceRefund: boolean;
    usesFederalAustrianTaxBrackets: boolean;
  };
  contributionBaseMonthly: number;
  socialInsuranceMonthly: {
    healthInsurance: number;
    pensionInsurance: number;
    unemploymentRate: number;
    unemploymentInsurance: number;
    chamberOfLabourLevy: number;
    housingContribution: number;
    total: number;
  };
  taxationYearly: {
    grossRegular: number;
    socialInsurance: number;
    employeeExpenseAllowance: number;
    taxableIncome: number;
    incomeTaxBeforeCredits: number;
    trafficTaxCredit: number;
    incomeTaxAfterCredits: number;
  };
  specialPaymentsYearly: {
    grossTotal: number;
    taxableSocialInsuranceBase: number;
    socialInsurance: number;
    taxFreeAmount: number;
    taxableAtSixPercent: number;
    taxAtSixPercent: number;
    taxedAtHigherRates: number;
    taxAtHigherRates: number;
    totalTax: number;
    netTotal: number;
  };
  monthlyIncomeTax: number;
  monthlyNet: number;
  yearlyNetFromRegularSalaryRuns: number;
  yearlyGrossIncludingSpecialPayments: number;
  yearlyNetIncludingSpecialPayments: number;
  monthlyNetPerHour: number;
}

export interface TargetNetInput {
  monthlyNet: number;
  expectedHourlyGross?: number;
}

const DEFAULT_RULES: AustriaPayrollRules = {
  state: "Steiermark",
  marginalEmploymentLimitMonthly: 551.1,
  maxContributionBaseMonthly: 6930,
  employeeExpenseAllowanceYearly: 132,
  trafficTaxCreditYearly: 496,
  socialInsurance: {
    health: 0.0387,
    pension: 0.1025,
    chamberOfLabour: 0.005,
    housingContributionOutsideVienna: 0.005,
  },
  unemploymentInsurance: [
    { upTo: 2225, rate: 0 },
    { upTo: 2427, rate: 0.01 },
    { upTo: 2630, rate: 0.02 },
    { upTo: Number.POSITIVE_INFINITY, rate: 0.0295 },
  ],
  taxBrackets: [
    { upTo: 13539, rate: 0 },
    { upTo: 21992, rate: 0.2 },
    { upTo: 36458, rate: 0.3 },
    { upTo: 70365, rate: 0.4 },
    { upTo: 104859, rate: 0.48 },
    { upTo: 1000000, rate: 0.5 },
    { upTo: Number.POSITIVE_INFINITY, rate: 0.55 },
  ],
};

const SPECIAL_PAYMENT_FIXED_TAX_BRACKETS: TaxBracket[] = [
  { upTo: 620, rate: 0 },
  { upTo: 25000, rate: 0.06 },
  { upTo: 50000, rate: 0.27 },
  { upTo: 83333, rate: 0.3575 },
];

export class NetSalaryService {
  public constructor(
    private readonly rules: AustriaPayrollRules = DEFAULT_RULES,
  ) {}

  /**
   * Calculates the net salary from one regular monthly gross salary.
   *
   * Intended usage in components:
   * - call this when the user enters a monthly gross salary amount
   * - pass the value in EUR before deductions
   * - do not pass a yearly salary here
   *
   * What it takes:
   * - `input.monthlyGross`: monthly gross salary in EUR for one normal salary run
   *
   * What it returns:
   * - a `NetSalaryResult` with monthly deduction values
   * - yearly tax calculation details used to derive the monthly income tax
   * - yearly totals including the Austrian 13th and 14th salary
   * - the final `monthlyNet` result for one regular month
   *
   * Important assumption:
   * - this method assumes the annual special payments are two extra salaries
   *   (`13.` and `14. Gehalt`), each equal to one monthly gross salary
   */
  public calculateFromGross(input: NetSalaryInput): NetSalaryResult {
    return this.calculateFromCompensation({
      monthlyGross: input.monthlyGross,
      weeklyHours: 38.5,
    });
  }

  /**
   * Normalizes the different gross-salary inputs used by the UI.
   *
   * Intended usage in components:
   * - use this when the user edits monthly gross, yearly gross, or hourly gross
   * - it returns all linked gross values so the form fields can auto-fill each other
   *
   * What it takes:
   * - `weeklyHours`: required weekly hours
   * - one of `monthlyGross`, `yearlyGross`, or `hourlyGross`
   *
   * What it returns:
   * - normalized monthly gross, yearly gross, hourly gross, and monthly hours
   *
   * Conversion rules:
   * - `yearlyGross = monthlyGross * 14`
   * - `averageMonthlyHours = weeklyHours * 52 / 12`
   * - `hourlyGross = monthlyGross / averageMonthlyHours`
   */
  public normalizeCompensationInput(
    input: CompensationInput,
  ): NormalizedCompensationInput {
    const weeklyHours = this.clamp(Number(input.weeklyHours) || 0, 0, 168);
    const averageMonthlyHours = this.roundCurrency((weeklyHours * 52) / 12);

    const monthlyFromMonthly = Number(input.monthlyGross);
    const monthlyFromYearly = Number(input.yearlyGross) / 14;
    const monthlyFromHourly =
      averageMonthlyHours > 0 ? Number(input.hourlyGross) * averageMonthlyHours : 0;

    const monthlyGross = this.clamp(
      this.pickFirstFinitePositive(monthlyFromMonthly, monthlyFromYearly, monthlyFromHourly),
      0,
      999_999_999,
    );
    const yearlyGross = this.roundCurrency(monthlyGross * 14);
    const hourlyGross =
      averageMonthlyHours > 0
        ? this.roundCurrency(monthlyGross / averageMonthlyHours)
        : 0;

    return {
      monthlyGross: this.roundCurrency(monthlyGross),
      yearlyGross,
      hourlyGross,
      weeklyHours: this.roundCurrency(weeklyHours),
      averageMonthlyHours,
    };
  }

  /**
   * Calculates the salary result from the richer component input model.
   *
   * Intended usage in components:
   * - call this when the form supports monthly gross, yearly gross, hourly gross,
   *   and weekly hours together
   *
   * What it takes:
   * - `weeklyHours`: weekly working hours
   * - one of `monthlyGross`, `yearlyGross`, or `hourlyGross`
   *
   * What it returns:
   * - the same `NetSalaryResult` as the monthly API
   * - plus normalized gross input values inside `result.input`
   */
  public calculateFromCompensation(
    input: CompensationInput,
  ): NetSalaryResult {
    const normalizedInput = this.normalizeCompensationInput(input);
    const monthlyGross = normalizedInput.monthlyGross;
    const isMarginalEmployment =
      monthlyGross <= this.rules.marginalEmploymentLimitMonthly;
    const contributionBase = isMarginalEmployment
      ? 0
      : Math.min(monthlyGross, this.rules.maxContributionBaseMonthly);

    // Employee social insurance is charged against the contribution base.
    // Once the salary reaches the ceiling, extra gross salary no longer
    // increases these contribution items.
    const healthInsurance =
      contributionBase * this.rules.socialInsurance.health;
    const pensionInsurance =
      contributionBase * this.rules.socialInsurance.pension;
    const unemploymentRate = isMarginalEmployment
      ? 0
      : this.getEmployeeUnemploymentRate(monthlyGross);
    const unemploymentInsurance = contributionBase * unemploymentRate;
    const chamberOfLabourLevy =
      contributionBase * this.rules.socialInsurance.chamberOfLabour;
    const housingContribution =
      contributionBase *
      this.rules.socialInsurance.housingContributionOutsideVienna;

    const monthlySocialInsuranceTotal = this.roundCurrency(
      healthInsurance +
        pensionInsurance +
        unemploymentInsurance +
        chamberOfLabourLevy +
        housingContribution,
    );

    // Regular monthly payroll is annualized across 12 months.
    // The special 13th/14th salary treatment is intentionally excluded here.
    const yearlyGrossRegular = monthlyGross * 12;
    const yearlySocialInsurance = monthlySocialInsuranceTotal * 12;

    // Taxable income starts from yearly gross, then subtracts employee
    // contributions and the standard employee expense allowance.
    const taxableIncomeYearly = Math.max(
      yearlyGrossRegular -
        yearlySocialInsurance -
        this.rules.employeeExpenseAllowanceYearly,
      0,
    );

    const incomeTaxBeforeCredits = this.calculateProgressiveIncomeTax(
      taxableIncomeYearly,
    );

    // The Verkehrsabsetzbetrag is applied after the progressive tax.
    const incomeTaxAfterCredits = this.roundCurrency(
      Math.max(
        incomeTaxBeforeCredits - this.rules.trafficTaxCreditYearly,
        0,
      ),
    );

    const monthlyIncomeTax = this.roundCurrency(incomeTaxAfterCredits / 12);
    const monthlyNet = this.roundCurrency(
      monthlyGross - monthlySocialInsuranceTotal - monthlyIncomeTax,
    );
    const specialPaymentsYearly = this.calculateSpecialPayments(
      monthlyGross,
      unemploymentRate,
    );
    const yearlyNetFromRegularSalaryRuns = this.roundCurrency(monthlyNet * 12);
    const yearlyGrossIncludingSpecialPayments = this.roundCurrency(
      yearlyGrossRegular + specialPaymentsYearly.grossTotal,
    );
    const yearlyNetIncludingSpecialPayments = this.roundCurrency(
      yearlyNetFromRegularSalaryRuns + specialPaymentsYearly.netTotal,
    );

    return {
      input: {
        monthlyGross: normalizedInput.monthlyGross,
        yearlyGross: normalizedInput.yearlyGross,
        hourlyGross: normalizedInput.hourlyGross,
        weeklyHours: normalizedInput.weeklyHours,
        averageMonthlyHours: normalizedInput.averageMonthlyHours,
        state: this.rules.state,
      },
      assumptions: {
        year: 2026,
        regularSalaryRunsPerYear: 12,
        includesSpecialPayments: true,
        includesSocialInsuranceRefund: false,
        usesFederalAustrianTaxBrackets: true,
      },
      contributionBaseMonthly: this.roundCurrency(contributionBase),
      socialInsuranceMonthly: {
        healthInsurance: this.roundCurrency(healthInsurance),
        pensionInsurance: this.roundCurrency(pensionInsurance),
        unemploymentRate,
        unemploymentInsurance: this.roundCurrency(unemploymentInsurance),
        chamberOfLabourLevy: this.roundCurrency(chamberOfLabourLevy),
        housingContribution: this.roundCurrency(housingContribution),
        total: monthlySocialInsuranceTotal,
      },
      taxationYearly: {
        grossRegular: this.roundCurrency(yearlyGrossRegular),
        socialInsurance: this.roundCurrency(yearlySocialInsurance),
        employeeExpenseAllowance: this.rules.employeeExpenseAllowanceYearly,
        taxableIncome: this.roundCurrency(taxableIncomeYearly),
        incomeTaxBeforeCredits,
        trafficTaxCredit: this.rules.trafficTaxCreditYearly,
        incomeTaxAfterCredits,
      },
      specialPaymentsYearly,
      monthlyIncomeTax,
      monthlyNet,
      yearlyNetFromRegularSalaryRuns,
      yearlyGrossIncludingSpecialPayments,
      yearlyNetIncludingSpecialPayments,
      monthlyNetPerHour:
        normalizedInput.averageMonthlyHours > 0
          ? this.roundCurrency(monthlyNet / normalizedInput.averageMonthlyHours)
          : 0,
    };
  }

  /**
   * Calculates the gross salary that is needed to reach a desired monthly net.
   *
   * Intended usage in components:
   * - use this when the user enters a target monthly net amount
   * - the service back-calculates the gross salary and then returns the normal
   *   salary result shape
   *
   * What it takes:
   * - `monthlyNet`: desired net salary for one regular month in EUR
   * - `weeklyHours`: weekly working hours used for the hourly gross conversion
   *
   * What it returns:
   * - a normal `NetSalaryResult` based on the estimated gross salary
   */
  public calculateFromTargetMonthlyNet(
    input: TargetNetInput,
  ): NetSalaryResult {
    const targetMonthlyNet = this.clamp(Number(input.monthlyNet) || 0, 0, 999_999_999);
    const expectedHourlyGross = this.clamp(
      Number(input.expectedHourlyGross) || 0,
      0,
      999_999_999,
    );
    const weeklyHours =
      expectedHourlyGross > 0
        ? this.calculateWeeklyHoursFromMonthlyAndHourlyGross(
            Math.max(targetMonthlyNet, 0),
            expectedHourlyGross,
          )
        : 38.5;

    if (targetMonthlyNet <= 0) {
      return this.calculateFromCompensation({
        monthlyGross: 0,
        weeklyHours,
      });
    }

    let low = 0;
    let high = Math.max(targetMonthlyNet * 2, 1000);

    while (
      this.calculateFromCompensation({ monthlyGross: high, weeklyHours }).monthlyNet <
      targetMonthlyNet
    ) {
      high *= 2;

      if (high > 999_999_999) {
        high = 999_999_999;
        break;
      }
    }

    for (let index = 0; index < 40; index += 1) {
      const mid = (low + high) / 2;
      const result = this.calculateFromCompensation({
        monthlyGross: mid,
        weeklyHours,
      });

      if (result.monthlyNet < targetMonthlyNet) {
        low = mid;
      } else {
        high = mid;
      }
    }

    return this.calculateFromCompensation({
      monthlyGross: high,
      weeklyHours:
        expectedHourlyGross > 0
          ? this.calculateWeeklyHoursFromMonthlyAndHourlyGross(high, expectedHourlyGross)
          : weeklyHours,
    });
  }

  /**
   * Formats a numeric EUR value for display in components.
   *
   * What it takes:
   * - `value`: any salary, tax, or deduction amount in EUR
   *
   * What it returns:
   * - a localized Austrian currency string, for example `€ 2.174,08`
   */
  public formatEuro(value: number): string {
    return new Intl.NumberFormat("de-AT", {
      style: "currency",
      currency: "EUR",
    }).format(value);
  }

  /**
   * Formats a numeric EUR value for compact table display without cents.
   *
   * What it takes:
   * - `value`: any salary, tax, or deduction amount in EUR
   *
   * What it returns:
   * - a localized Austrian currency string rounded to full EUR
   */
  public formatEuroRounded(value: number): string {
    return new Intl.NumberFormat("de-AT", {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
      useGrouping: false,
    }).format(value);
  }

  /**
   * Formats a numeric EUR value for compact table display with cents and
   * without thousands separators.
   */
  public formatEuroPlain(value: number): string {
    return new Intl.NumberFormat("de-AT", {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
      useGrouping: false,
    }).format(value);
  }

  /**
   * Formats a decimal rate for display in components.
   *
   * What it takes:
   * - `value`: a decimal fraction like `0.0295`
   *
   * What it returns:
   * - a percentage string like `2.95%`
   */
  public formatPercent(value: number): string {
    return `${this.roundCurrency(value * 100)}%`;
  }

  /**
   * Calculates the yearly Austrian special payments that belong to a monthly
   * gross salary input.
   *
   * Intended usage in components:
   * - use this if the UI needs a separate section for the 13th and 14th salary
   *
   * What it takes:
   * - `monthlyGross`: one regular monthly gross salary in EUR
   *
   * What it returns:
   * - the combined yearly result for both special payments together
   *
   * Important assumption:
   * - assumes two special payments per year, each equal to one monthly salary
   */
  public calculateSpecialPaymentsFromMonthlyGross(
    monthlyGross: number,
  ): NetSalaryResult["specialPaymentsYearly"] {
    const normalizedMonthlyGross = this.clamp(Number(monthlyGross) || 0, 0, 999_999_999);
    const isMarginalEmployment =
      normalizedMonthlyGross <= this.rules.marginalEmploymentLimitMonthly;
    const unemploymentRate = isMarginalEmployment
      ? 0
      : this.getEmployeeUnemploymentRate(normalizedMonthlyGross);

    return this.calculateSpecialPayments(normalizedMonthlyGross, unemploymentRate);
  }

  /**
   * Formats a numeric hour value for display in components.
   *
   * What it takes:
   * - `value`: hours as a number
   *
   * What it returns:
   * - a string with up to two decimal places, for example `38.5`
   */
  public formatHours(value: number): string {
    return new Intl.NumberFormat("de-AT", {
      maximumFractionDigits: 2,
    }).format(value);
  }

  private getEmployeeUnemploymentRate(monthlyGross: number): number {
    const gross = Math.max(monthlyGross, 0);

    return (
      this.rules.unemploymentInsurance.find((band) => gross <= band.upTo)?.rate ??
      0.0295
    );
  }

  private calculateProgressiveIncomeTax(taxableIncome: number): number {
    let tax = 0;
    let previousLimit = 0;

    for (const bracket of this.rules.taxBrackets) {
      if (taxableIncome <= previousLimit) {
        break;
      }

      const taxedPart = Math.min(taxableIncome, bracket.upTo) - previousLimit;
      tax += taxedPart * bracket.rate;
      previousLimit = bracket.upTo;
    }

    return this.roundCurrency(tax);
  }

  private calculateSpecialPayments(
    monthlyGross: number,
    unemploymentRate: number,
  ): NetSalaryResult["specialPaymentsYearly"] {
    const grossTotal = this.roundCurrency(monthlyGross * 2);
    const taxableSocialInsuranceBase = this.roundCurrency(
      Math.min(grossTotal, this.rules.maxContributionBaseMonthly * 2),
    );

    // For Austrian Sonderzahlungen we only use the employee shares for health,
    // pension, and unemployment insurance. Arbeiterkammerumlage and the
    // Wohnbauforderungsbeitrag are not charged on these special payments.
    const specialPaymentSocialInsuranceRate =
      this.rules.socialInsurance.health +
      this.rules.socialInsurance.pension +
      unemploymentRate;
    const socialInsurance = this.roundCurrency(
      taxableSocialInsuranceBase * specialPaymentSocialInsuranceRate,
    );

    const taxableAfterSocialInsurance = this.roundCurrency(
      Math.max(grossTotal - socialInsurance, 0),
    );

    let remainingTaxBase = taxableAfterSocialInsurance;
    let previousLimit = 0;
    let taxFreeAmount = 0;
    let taxableAtSixPercent = 0;
    let taxAtSixPercent = 0;
    let taxedAtHigherRates = 0;
    let taxAtHigherRates = 0;

    for (const bracket of SPECIAL_PAYMENT_FIXED_TAX_BRACKETS) {
      if (remainingTaxBase <= 0) {
        break;
      }

      const availableInBracket = bracket.upTo - previousLimit;
      const amountInBracket = Math.min(remainingTaxBase, availableInBracket);
      const taxForBracket = amountInBracket * bracket.rate;

      if (bracket.rate === 0) {
        taxFreeAmount += amountInBracket;
      } else if (bracket.rate === 0.06) {
        taxableAtSixPercent += amountInBracket;
        taxAtSixPercent += taxForBracket;
      } else {
        taxedAtHigherRates += amountInBracket;
        taxAtHigherRates += taxForBracket;
      }

      remainingTaxBase -= amountInBracket;
      previousLimit = bracket.upTo;
    }

    // For any unusually high overflow above the fixed-rate special-payment
    // bands, we use the top rate from those bands in this first version.
    if (remainingTaxBase > 0) {
      taxedAtHigherRates += remainingTaxBase;
      taxAtHigherRates += remainingTaxBase * 0.3575;
    }

    const totalTax = this.roundCurrency(taxAtSixPercent + taxAtHigherRates);
    const netTotal = this.roundCurrency(grossTotal - socialInsurance - totalTax);

    return {
      grossTotal: this.roundCurrency(grossTotal),
      taxableSocialInsuranceBase,
      socialInsurance,
      taxFreeAmount: this.roundCurrency(taxFreeAmount),
      taxableAtSixPercent: this.roundCurrency(taxableAtSixPercent),
      taxAtSixPercent: this.roundCurrency(taxAtSixPercent),
      taxedAtHigherRates: this.roundCurrency(taxedAtHigherRates),
      taxAtHigherRates: this.roundCurrency(taxAtHigherRates),
      totalTax,
      netTotal,
    };
  }

  private roundCurrency(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  private pickFirstFinitePositive(...values: number[]): number {
    for (const value of values) {
      if (Number.isFinite(value) && value > 0) {
        return value;
      }
    }

    return 0;
  }

  private calculateWeeklyHoursFromMonthlyAndHourlyGross(
    monthlyGross: number,
    hourlyGross: number,
  ): number {
    if (hourlyGross <= 0) {
      return 0;
    }

    return this.roundCurrency((monthlyGross / hourlyGross) * (12 / 52));
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
  }
}

export const netSalaryService = new NetSalaryService();
