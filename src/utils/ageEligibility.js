export const MIN_REGISTRATION_AGE = 18;

export function formatDateInputValue(
  date
) {
  if (!(date instanceof Date)) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");
  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function getLatestEligibleDateOfBirth(
  asOf = new Date()
) {
  const latest = new Date(asOf);
  latest.setFullYear(
    latest.getFullYear() -
      MIN_REGISTRATION_AGE
  );

  return formatDateInputValue(
    latest
  );
}

export function getEarliestDateOfBirthInput(
  asOf = new Date()
) {
  const earliest = new Date(asOf);
  earliest.setFullYear(
    earliest.getFullYear() - 120
  );

  return formatDateInputValue(
    earliest
  );
}

export function parseDateOfBirth(
  value
) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(
      value
    )
  ) {
    return null;
  }

  const [year, month, day] =
    value.split("-").map(Number);
  const parsed = new Date(
    year,
    month - 1,
    day
  );

  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !==
      month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
}

export function calculateAge(
  birthDate,
  asOf = new Date()
) {
  if (
    !(birthDate instanceof Date) ||
    Number.isNaN(
      birthDate.getTime()
    )
  ) {
    return null;
  }

  let age =
    asOf.getFullYear() -
    birthDate.getFullYear();
  const monthDiff =
    asOf.getMonth() -
    birthDate.getMonth();
  const dayDiff =
    asOf.getDate() -
    birthDate.getDate();

  if (
    monthDiff < 0 ||
    (monthDiff === 0 && dayDiff < 0)
  ) {
    age -= 1;
  }

  return age;
}

export function getAgeEligibility(
  dateOfBirthValue,
  asOf = new Date()
) {
  const birthDate =
    parseDateOfBirth(
      dateOfBirthValue
    );

  if (!birthDate) {
    return {
      birthDate: null,
      age: null,
      isEligible: false,
      message:
        "Enter a valid date of birth.",
    };
  }

  const age = calculateAge(
    birthDate,
    asOf
  );

  if (age == null) {
    return {
      birthDate,
      age: null,
      isEligible: false,
      message:
        "Enter a valid date of birth.",
    };
  }

  if (age < MIN_REGISTRATION_AGE) {
    return {
      birthDate,
      age,
      isEligible: false,
      message: `You must be at least ${MIN_REGISTRATION_AGE} years old to create an account. Based on your date of birth, you are ${age}.`,
    };
  }

  return {
    birthDate,
    age,
    isEligible: true,
    message: `Age verified: ${age} years old.`,
  };
}

export const AGE_CONFIRMATION_LABEL =
  "I confirm I am at least 18 years old based on my date of birth above.";
