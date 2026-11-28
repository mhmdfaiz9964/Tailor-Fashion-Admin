export function numberToWords(amount: number): string {
  if (isNaN(amount) || amount === 0) return "Zero Rupees Only";

  const singleDigits = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
  const teens = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function convertTwoDigits(num: number): string {
    if (num < 10) return singleDigits[num];
    if (num < 20) return teens[num - 10];
    const unit = num % 10;
    return tens[Math.floor(num / 10)] + (unit ? " " + singleDigits[unit] : "");
  }

  function convertThreeDigits(num: number): string {
    const hundred = Math.floor(num / 100);
    const rest = num % 100;
    let str = "";
    if (hundred > 0) {
      str += singleDigits[hundred] + " Hundred";
      if (rest > 0) str += " and ";
    }
    if (rest > 0) {
      str += convertTwoDigits(rest);
    }
    return str;
  }

  const integerPart = Math.floor(Math.abs(amount));
  const decimalPart = Math.round((Math.abs(amount) - integerPart) * 100);

  let result = "";

  // Split into Crores (10,000,000), Lakhs (100,000), Thousands (1,000), Hundreds (100)
  const crore = Math.floor(integerPart / 10000000);
  let rem = integerPart % 10000000;

  const lakh = Math.floor(rem / 100000);
  rem = rem % 100000;

  const thousand = Math.floor(rem / 1000);
  rem = rem % 1000;

  const hundred = rem;

  if (crore > 0) {
    result += convertThreeDigits(crore) + " Crore ";
  }
  if (lakh > 0) {
    result += convertThreeDigits(lakh) + " Lakh ";
  }
  if (thousand > 0) {
    result += convertThreeDigits(thousand) + " Thousand ";
  }
  if (hundred > 0) {
    result += convertThreeDigits(hundred) + " ";
  }

  result = result.trim() + " Rupees";

  if (decimalPart > 0) {
    result += " and " + convertTwoDigits(decimalPart) + " Cents";
  }

  return result + " Only";
}
