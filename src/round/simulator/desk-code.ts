const checkDigit = (firstThree: string) =>
  String([...firstThree].reduce((sum, digit) => sum + Number(digit), 0) % 10);

export const deskCodeFrom = (firstThree: string) => firstThree + checkDigit(firstThree);

export const isDeskCode = (code: string, desk: string) =>
  code === desk || (/^\d{4}$/.test(code) && code[3] === checkDigit(code.slice(0, 3)));
