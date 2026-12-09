/* AI Code Mentor - practice.js
   Practice questions grouped by the same categories the analyzer uses,
   so practice always matches the mistakes the student actually made. */
(function (root) {
  'use strict';

  const BANK = {
    syntax: [
      { lang: 'python', prompt: 'This Python code has a bug. What is wrong?', code: 'for i in range(3)\n    print(i)',
        options: ['The range is too small', 'The for line is missing a colon at the end', 'print needs two arguments', 'i is not defined'], answer: 1,
        hint: 'Look at the very end of the first line. What does Python expect there?',
        explain: 'Python needs a colon (:) at the end of lines like for, if, while and def. It tells Python an indented block comes next.' },
      { lang: 'java', prompt: 'Why will this Java code not compile?', code: 'int total = 5 + 3\nSystem.out.println(total);',
        options: ['There is a missing semicolon after 5 + 3', 'int is not a valid type', 'println is spelled wrong', 'total must be a String'], answer: 0,
        hint: 'How does the second line end? Compare it with the first line.',
        explain: 'Java statements end with a semicolon. Without it the compiler cannot tell where the first statement stops.' },
      { lang: 'javascript', prompt: 'What is wrong with this call?', code: 'function add(a, b) {\n  return a + b;\n}\nconsole.log(add(2 3));',
        options: ['add needs a third parameter', 'A comma is missing between 2 and 3', 'return is not allowed here', 'console.log is spelled wrong'], answer: 1,
        hint: 'When you give a function more than one input, what do you put between them?',
        explain: 'Arguments in a function call are separated by commas: add(2, 3).' }
    ],
    brackets: [
      { lang: 'javascript', prompt: 'This line causes an error. Why?', code: 'console.log("Hello);',
        options: ['console.log does not exist', 'The text is missing its closing quote', 'Semicolons are not allowed', 'Hello must be a number'], answer: 1,
        hint: 'Find the quote that opens the text. Is there a matching one?',
        explain: 'Text needs a quote at both ends. Here the closing " is missing, so the text never ends.' },
      { lang: 'python', prompt: 'Which problem does this line have?', code: 'print((2 + 3)',
        options: ['It has more ( than )', 'It has more ) than (', 'print cannot take numbers', 'Nothing, it is fine'], answer: 0,
        hint: 'Count the opening parentheses, then count the closing ones.',
        explain: 'There are two ( but only one ). Every opening bracket needs a closing partner.' },
      { lang: 'java', prompt: 'What is missing in this code?', code: 'if (x > 3) {\n    System.out.println("big");',
        options: ['A semicolon after the if', 'A closing } to end the block', 'The word else', 'Quotes around x'], answer: 1,
        hint: 'The { opens a block. What should end it?',
        explain: 'The { that opens the if block needs a matching } after the last line of the block.' }
    ],
    comparison: [
      { lang: 'python', prompt: 'What is wrong with this condition?', code: 'x = 5\nif x = 5:\n    print("five")',
        options: ['x should be a string', 'The if uses = (store) instead of == (compare)', 'print needs braces', 'Nothing is wrong'], answer: 1,
        hint: 'Does this if line store something or ask a question?',
        explain: 'A single = stores a value. Conditions need == to ask "are these equal?".' },
      { lang: 'java', prompt: 'Which is the safest way to check that two Strings have the same text?', code: 'String a = "hi";\nString b = new String("hi");',
        options: ['a == b', 'a.equals(b)', 'a = b', 'a.length == b'], answer: 1,
        hint: 'Strings have a method designed to compare their letters.',
        explain: 'In Java, == compares whether both variables are the same object. .equals() compares the actual text.' },
      { lang: 'javascript', prompt: 'Why does this never print "match"?', code: 'let n = "5";\nif (n === 5) {\n  console.log("match");\n}',
        options: ['=== also compares the type, and "5" is text, not a number', 'if cannot use ===', 'n is not defined', 'console.log is missing quotes'], answer: 0,
        hint: 'Look at the quotes around the 5 on the first line.',
        explain: '"5" is text and 5 is a number. === checks both value and type, so they are not equal.' }
    ],
    loops: [
      { lang: 'javascript', prompt: 'What does the loop print on its last pass?', code: 'let arr = [10, 20, 30];\nfor (let i = 0; i <= arr.length; i++) {\n  console.log(arr[i]);\n}',
        options: ['30', 'undefined', 'It crashes the browser', 'Nothing'], answer: 1,
        hint: 'arr.length is 3. What is stored at position 3?',
        explain: 'Positions are 0, 1 and 2. The loop also tries position 3, which does not exist, so JavaScript gives undefined. Using < instead of <= fixes it.' },
      { lang: 'python', prompt: 'Which numbers does this print?', code: 'for i in range(1, 5):\n    print(i)',
        options: ['1 2 3 4 5', '1 2 3 4', '0 1 2 3 4', '2 3 4 5'], answer: 1,
        hint: 'range(start, stop) stops BEFORE reaching the stop number.',
        explain: 'range(1, 5) starts at 1 and stops before 5, so it prints 1, 2, 3, 4.' },
      { lang: 'java', prompt: 'What happens when this runs?', code: 'int[] a = new int[4];\na[4] = 10;',
        options: ['The array grows to hold the value', 'An ArrayIndexOutOfBoundsException is thrown', 'It prints 10', 'It does not compile because int[] is invalid'], answer: 1,
        hint: 'An array of size 4 has positions starting at 0. What is the last one?',
        explain: 'Valid positions are 0 to 3. Position 4 is outside the array, so Java throws an exception.' }
    ],
    types: [
      { lang: 'python', prompt: 'Why does this crash?', code: 'age = input("Age: ")\nprint(age + 1)',
        options: ['input() returns text, and you cannot add a number to text', 'print cannot use +', 'age must be a list', 'input needs two arguments'], answer: 0,
        hint: 'Even if you type 12, what type of value does input() return?',
        explain: 'input() always returns a string. Convert it with int(age) before doing maths with it.' },
      { lang: 'python', prompt: 'Which idea fixes this line?', code: 'print("Score: " + 10)',
        options: ['Convert 10 to text (for example with str()) before joining', 'Remove the quotes', 'Use ++ instead of +', 'Call print twice'], answer: 0,
        hint: 'Python will only join text with text. What kind of value is 10?',
        explain: 'You cannot join text and a number directly. Turn the number into text first, or use an f-string.' },
      { lang: 'java', prompt: 'Why does Java refuse this line?', code: 'int n = 3.7;',
        options: ['3.7 is a decimal, and an int holds only whole numbers', 'n is a reserved word', 'int needs quotes', 'Semicolons are not allowed'], answer: 0,
        hint: 'What would happen to the .7 if it were stored in an int?',
        explain: 'An int cannot hold decimals. Use double for decimal values, or convert on purpose.' }
    ],
    usage: [
      { lang: 'javascript', prompt: 'What is wrong with this code?', code: 'let word = "hello";\nconsole.log(word.length());',
        options: ['length is a property, so it has no parentheses', 'word is not a string', 'console.log needs two arguments', 'hello must use single quotes'], answer: 0,
        hint: 'Is length something you read, or something you call?',
        explain: 'In JavaScript, .length is a property. Writing .length() tries to call a number as a function.' },
      { lang: 'python', prompt: 'What does this print?', code: 'nums = [1, 2]\nnums = nums.append(3)\nprint(nums)',
        options: ['[1, 2, 3]', 'None', '[3]', 'An error message'], answer: 1,
        hint: 'append changes the list itself. What does it hand back?',
        explain: 'append() returns None, so nums becomes None. Call nums.append(3) on its own line.' },
      { lang: 'javascript', prompt: 'What happens on the second line?', code: 'const total = 0;\ntotal = total + 5;',
        options: ['total becomes 5', 'A TypeError, because const cannot be reassigned', 'total becomes 0', 'Nothing, the line is skipped'], answer: 1,
        hint: 'What does the word const promise about the variable?',
        explain: 'A const variable can only be assigned once. Use let for values that change.' }
    ],
    indentation: [
      { lang: 'python', prompt: 'What error does this code give?', code: 'def greet():\nprint("hi")',
        options: ['IndentationError: expected an indented block', 'NameError', 'No error', 'TypeError'], answer: 0,
        hint: 'Look at where print starts compared with def.',
        explain: 'The body of a function must be indented under the def line.' },
      { lang: 'python', prompt: 'Why is the last line a problem?', code: 'if True:\n    print("a")\n  print("b")',
        options: ['Its indentation matches no earlier level', 'print needs parentheses', 'if True is invalid', 'Nothing is wrong'], answer: 0,
        hint: 'Count the spaces at the start of each line.',
        explain: 'Lines in the same block need exactly the same indentation. The last line has 2 spaces, which matches neither 0 nor 4.' }
    ],
    setup: [
      { lang: 'cpp', prompt: 'What is missing so this compiles?', code: '#include <iostream>\nint main() {\n  cout << "Hi";\n  return 0;\n}',
        options: ['Nothing, it is fine', 'std:: in front of cout (or using namespace std;)', 'A semicolon after main', 'A double return type'], answer: 1,
        hint: 'Where does the name cout live?',
        explain: 'cout belongs to the std namespace, so write std::cout or add using namespace std; near the top.' },
      { lang: 'python', prompt: 'Which line must come first for this to work?', code: 'print(math.sqrt(16))',
        options: ['import math', 'include math', 'using math', 'math.start()'], answer: 0,
        hint: 'Is math built in, or a library you must bring in?',
        explain: 'Python modules such as math must be imported before you use them.' }
    ],
    math: [
      { lang: 'python', prompt: 'What happens here?', code: 'result = 10 / 0',
        options: ['result becomes 0', 'ZeroDivisionError is raised', 'result becomes Infinity', 'Python prints None'], answer: 1,
        hint: 'Can any number be divided by zero?',
        explain: 'Python raises ZeroDivisionError. Check the divisor is not zero first.' },
      { lang: 'java', prompt: 'What happens when this runs?', code: 'int r = 10 / 0;',
        options: ['r is 0', 'An ArithmeticException is thrown', 'r is Infinity', 'It prints nothing and continues'], answer: 1,
        hint: 'Whole-number division has no value for "divide by zero".',
        explain: 'Dividing an int by zero throws an ArithmeticException in Java.' },
      { lang: 'javascript', prompt: 'What does this print?', code: 'console.log(10 / 0);',
        options: ['An error', '0', 'Infinity', 'null'], answer: 2,
        hint: 'JavaScript handles this differently from many languages.',
        explain: 'JavaScript returns Infinity instead of crashing. It is rarely what you want, so check for zero yourself.' }
    ]
  };

  /* Pick questions for the given categories, preferring the student's language. */
  function buildQueue(cats, lang) {
    const per = cats.length > 3 ? 2 : 3;
    const out = [];
    cats.forEach(cat => {
      const bank = BANK[cat] || [];
      const same = bank.filter(q => q.lang === lang);
      const other = bank.filter(q => q.lang !== lang);
      same.concat(other).slice(0, per).forEach(q => out.push(Object.assign({ cat }, q)));
    });
    return out;
  }

  const api = { BANK, buildQueue };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AICodePractice = api;
})(typeof window !== 'undefined' ? window : globalThis);
