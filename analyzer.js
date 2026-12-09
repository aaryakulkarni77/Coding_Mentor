/* AI Code Mentor - analyzer.js
   Rule-based static checks for JavaScript, Python, Java and C++.
   IMPORTANT: nothing in this file RUNS the student's code. Every finding is
   based on evidence found in the text (a line, a pattern, a parser message).
   If no evidence is found, the analyzer says so instead of guessing. */
(function (root) {
  'use strict';

  const LANGS = { javascript: 'JavaScript', python: 'Python', java: 'Java', cpp: 'C++' };
  const CAT_LABELS = {
    syntax: 'Syntax & punctuation',
    brackets: 'Brackets & quotes',
    comparison: 'Comparing values',
    loops: 'Loops & boundaries',
    types: 'Data types',
    usage: 'Using methods & variables',
    indentation: 'Indentation',
    setup: 'Imports & setup',
    math: 'Math & division'
  };
  const CLOSE = { '(': ')', '[': ']', '{': '}' };

  /* ---------- Concept explanations (small steps) ---------- */
  const C = {
    syntax: { title: 'Syntax: the grammar of code', points: [
      'Every language has strict punctuation rules, a bit like grammar in English.',
      'Python uses a colon (:) at the end of a line like if, for, while or def to say "an indented block comes next".',
      'Java and C++ end most statements with a semicolon (;) so the computer knows where one instruction stops.',
      'When the grammar is wrong the computer stops before running anything. The message often points near the real problem, not always exactly at it.'] },
    brackets: { title: 'Brackets and quotes come in pairs', points: [
      'Every opening ( [ { and every opening quote needs its own closing partner.',
      'The computer reads left to right and keeps a "still open" list. The most recently opened one must be closed first.',
      'When one is missing, the error message often shows up lines later, so look at where the bracket was opened.'] },
    assign: { title: 'Storing a value vs. asking a question', points: [
      'A single = stores a value in a variable: score = 5.',
      'Two equals signs (==) ask a question: "are these equal?". JavaScript also has === which compares without converting types.',
      'An if or while condition should ask a question. It should not store a value.'] },
    stringeq: { title: 'Comparing text in Java', points: [
      'For text (String), == checks whether two variables point to the very same object in memory.',
      'Two Strings can hold identical letters but still be different objects, so == may say false.',
      'The .equals() method compares the letters themselves, which is what you usually want.'] },
    looseeq: { title: '== vs === in JavaScript', points: [
      '== converts the types first, so "5" == 5 is true.',
      '=== compares the value AND the type, so "5" === 5 is false.',
      'Most JavaScript developers use === by default because it surprises you less.'] },
    undefinedVar: { title: 'Using a variable that may not exist', points: [
      'A variable name must match the name used when it was declared.',
      'JavaScript treats age and ag as two different names, even though they look similar.',
      'Check the spelling of the variable and compare it with the declaration before using it.'] },
    nan: { title: 'NaN is never equal to anything', points: [
      'NaN means "not a number", the result of things like 0 / "abc".',
      'NaN is the one value that is not equal to anything, not even itself, so x === NaN is always false.',
      'JavaScript has a built-in check made for this job: Number.isNaN().'] },
    loops: { title: 'Loop boundaries and counting from zero', points: [
      'Lists and arrays count from 0, so a list with 5 items has positions 0 to 4.',
      'Position 5 (the length) does not exist. Asking for it gives undefined, an error, or garbage depending on the language.',
      'Use < (less than) with the length. Using <= goes one step too far.'] },
    endless: { title: 'Loops that never end', points: [
      'A while loop keeps going as long as its condition stays true.',
      'Something inside the loop must eventually make the condition false (for example by changing a counter) or leave the loop with break/return.',
      'If nothing changes, the loop runs forever and your program appears frozen.'] },
    bounds: { title: 'Valid positions in an array', points: [
      'An array created with size N has valid positions 0 up to N - 1.',
      'Position N is just outside the array.',
      'Java throws an ArrayIndexOutOfBoundsException. C++ does not check, so it may silently read or overwrite other memory.'] },
    types: { title: 'Data types: text is not a number', points: [
      'Values have types, such as text (string) and number (int, float).',
      'input() in Python always gives you text, even when the person types 25.',
      'You must convert text to a number (for example with int()) before doing maths with it, and convert a number to text before joining it to a string.'] },
    typematch: { title: 'Matching a variable to its value', points: [
      'In Java and C++ a variable has a fixed type, such as int (whole numbers) or String (text).',
      'You cannot put a value of a different kind into it without converting.',
      'A decimal like 3.7 does not fit inside an int in Java, because it would lose the .7.'] },
    lengthc: { title: 'Property or method?', points: [
      'Some things are properties (you just read them) and some are methods (you call them with parentheses).',
      'In JavaScript, .length is a property of strings and arrays, so no parentheses.',
      'In Java it depends: arrays use .length, Strings use .length(). Mixing them up causes an error.'] },
    returns: { title: 'What a method returns', points: [
      'Some methods change a list in place and return nothing (Python gives you None).',
      'list.append(x) is one of them. It changes the list itself.',
      'If you assign the result back (nums = nums.append(3)) you replace your list with nothing.'] },
    constc: { title: 'const means "cannot be reassigned"', points: [
      'const creates a variable that can only be given a value once.',
      'Trying to give it a new value later throws a TypeError.',
      'Use let for a variable that needs to change, such as a counter or a total.'] },
    selfc: { title: 'Methods need self', points: [
      'In a Python class, a method is called on an object, like dog.bark().',
      'Python automatically passes that object in as the first argument, which by convention is named self.',
      'If the method does not have a place to receive it, you get a TypeError.'] },
    indent: { title: 'Python uses indentation as structure', points: [
      'In Python, spaces at the start of a line show which block the line belongs to.',
      'After a line ending in a colon, the next lines must be indented further.',
      'Every line in the same block must use exactly the same indentation. Use spaces only (4 per level is the common choice) and do not mix tabs and spaces.'] },
    setup: { title: 'Bringing in the tools you use', points: [
      'Many useful tools live in libraries that must be brought in before use (import, #include, using).',
      'If you use a tool the program has not been told about, the computer says it does not know the name.',
      'In C++, names like cout live in the std namespace, so write std::cout or add using namespace std;.'] },
    math: { title: 'Dividing by zero', points: [
      'Dividing by zero has no valid answer in maths.',
      'Python raises ZeroDivisionError. Java raises ArithmeticException for whole numbers. C++ has undefined behaviour. JavaScript gives Infinity.',
      'Check that the divisor is not zero before you divide, especially when it comes from a variable.'] }
  };

  /* ---------- Issue templates ---------- */
  const T = {
    bracket: { cat: 'brackets', sev: 'error', concept: C.brackets,
      title: x => x.kind === 'open' ? `The "${x.ch}" is never closed` : x.kind === 'extra' ? `Extra closing "${x.ch}"` : 'Brackets do not match up',
      what: x => x.kind === 'open' ? `The "${x.ch}" opened on line ${x.line} has no matching "${CLOSE[x.ch]}" anywhere after it.`
        : x.kind === 'extra' ? `Line ${x.line} has a closing "${x.ch}", but nothing was open to close.`
        : `The "${x.open.ch}" opened on line ${x.open.line} should be closed by "${CLOSE[x.open.ch]}", but line ${x.line} closes it with "${x.ch}".`,
      hints: () => ['Read the line mentioned above slowly from left to right. Count the opening brackets and the closing brackets. Do the numbers match?',
        'Brackets close in reverse order: the last one opened is the first one closed. Try pairing each opener with its closer, like matching socks.',
        'The fix is a single character: add or remove one bracket so every opener has exactly one partner, in the right order. Try it, then analyze again.'] },
    unclosed_string: { cat: 'brackets', sev: 'error', concept: C.brackets,
      title: () => 'A quote is never closed',
      what: () => 'A piece of text starts with a quote on this line, but the line ends before the matching closing quote.',
      hints: () => ['Find the opening quote on this line. Where do you expect the text to end?',
        'Text must start and end with the same kind of quote (" with ", or \' with \').',
        'Add the missing closing quote at the end of the text. If your text contains a quote of the same kind, it needs a backslash in front of it.'] },
    js_parser: { cat: 'syntax', sev: 'error', concept: C.syntax,
      title: () => 'JavaScript reports a syntax problem',
      what: x => `JavaScript's own parser read your code (without running it) and reported: "${x.msg}". Messages like this usually mean something is missing or out of place, such as a comma, an operator or a keyword, close to where the problem starts.`,
      hints: () => ['Look at the message above. Which word or symbol does it mention? Find it in your code.',
        'Check the line before the one that looks wrong. A missing comma, operator or bracket there often makes the NEXT thing look unexpected.',
        'Read the statement out loud as if it were a sentence. Where does the "grammar" break? Fix that spot and analyze again.'] },
    missing_colon: { cat: 'syntax', sev: 'error', concept: C.syntax,
      title: () => 'Missing colon at the end of the line',
      what: () => 'This line starts a block (like if, for, while, def or class) but does not end with a colon ( : ). Python uses the colon to say "an indented block comes next".',
      hints: () => ['Look at the very end of this line. What character does Python expect there?',
        'Lines that begin a block (if, elif, else, for, while, def, class, try, except) end with a colon.',
        'Add a colon at the end of the line. Nothing else on the line needs to change.'] },
    py2_print: { cat: 'syntax', sev: 'error', concept: C.syntax,
      title: () => 'print needs parentheses in Python 3',
      what: () => 'In Python 3, print is a function, so what you want to show goes inside parentheses. This line uses the older Python 2 style.',
      hints: () => ['How do you normally call a function, like len(x)? Compare that with this line.',
        'Functions take their input inside parentheses.',
        'Wrap everything you want to print in parentheses right after the word print.'] },
    incr_py: { cat: 'syntax', sev: 'error', concept: C.syntax,
      title: () => 'Python has no ++ or -- operator',
      what: () => 'Languages like Java and JavaScript have i++ and i--, but Python does not, so this line is not valid.',
      hints: () => ['Think about what i++ really does to the variable i.',
        'Python spells "add one to i" using the longer form that also works for adding any number.',
        'Use the add-and-assign operator with 1 (or -= for going down).'] },
    else_if_py: { cat: 'syntax', sev: 'error', concept: C.syntax,
      title: () => '"else if" is not how Python spells it',
      what: () => 'Python has a single combined keyword for "otherwise, if this other condition is true". Writing it as two separate words is not valid.',
      hints: () => ['Python likes short keywords. Is there a one-word version of "else if"?',
        'The word starts with "el" and ends with "if".',
        'Replace "else if" with the one-word keyword elif, and keep the colon at the end.'] },
    missing_semicolon: { cat: 'syntax', sev: 'error', concept: C.syntax,
      title: () => 'Missing semicolon',
      what: x => `In ${LANGS[x.lang]}, a statement must end with a semicolon ( ; ). It tells the computer where one instruction stops and the next starts. This line looks like a complete statement but does not end with one.`,
      hints: () => ['Look at the end of this line. How do the lines around it end?',
        'Most statements (declarations, assignments, print/cout lines, return) finish with a semicolon.',
        'Add a semicolon at the very end of this line.'] },
    assign_in_condition: { cat: 'comparison', concept: C.assign,
      sev: x => (x.lang === 'python' || x.lang === 'java') ? 'error' : 'warning',
      title: () => 'Using = where you probably want a comparison',
      what: x => `Inside this condition there is a single equals sign ( = ). A single = stores a value, it does not ask whether two things are equal. ${x.lang === 'python' ? 'Python reports this as a syntax error.' : x.lang === 'java' ? 'Java does not allow this in an if or while unless the value is true/false.' : 'The code may still run, but it changes the variable instead of comparing it, which is rarely what you want.'}`,
      hints: () => ['Read the condition out loud as a question. Is it asking something, or telling the computer to store something?',
        '= stores a value. == asks "are these equal?".',
        'Change the single = inside the condition into the symbol that compares two values.'] },
    string_eq_java: { cat: 'comparison', sev: 'warning', concept: C.stringeq,
      title: () => 'Comparing text with == in Java',
      what: () => 'In Java, == on Strings checks if both sides are the same object, not whether the letters are the same. It can give false even when the text looks identical.',
      hints: () => ['Do you want to know if two Strings are the same object, or if they spell the same thing?',
        'Strings have a method designed to compare their letters.',
        'Use the .equals() method of the first String and pass the second one in the parentheses.'] },
    loose_equal_js: { cat: 'comparison', sev: 'warning', concept: C.looseeq,
      title: () => 'Loose equality (==) in JavaScript',
      what: () => 'This line uses == (or !=), which converts types before comparing. For example "5" == 5 is true. This is not always an error, but it is a common source of surprising bugs.',
      hints: () => ['Could the two values ever be different types, like a string and a number?',
        '=== (and !==) also checks the type, so there are no hidden conversions.',
        'If you want an exact comparison, use === or !== instead.'] },
    nan_compare: { cat: 'comparison', sev: 'warning', concept: C.nan,
      title: () => 'Comparing a value with NaN',
      what: () => 'NaN ("not a number") is never equal to anything, not even to itself. A comparison written like x === NaN is always false.',
      hints: () => ['What do you expect this comparison to do when the value really is NaN?',
        'NaN is special: it fails every equality test.',
        'Use the built-in function made for this check: Number.isNaN(value).'] },
    off_by_one: { cat: 'loops', sev: 'warning', concept: C.loops,
      title: () => 'Loop may run one step too far',
      what: x => `This loop is allowed to reach the full length of the list (${x.detail}). Positions start at 0, so the last valid position is one less than the length. If the loop body uses this counter as an index, the final pass goes past the end. I have not run the code, so this is a "possible" problem.`,
      hints: () => ['A list with 3 items has positions 0, 1 and 2. What position does the loop try on its last pass?',
        'Compare "less than" (<) with "less than or equal to" (<=) when your limit is the length.',
        'Change the loop condition so the counter stops before it reaches the length (or, in Python, remove the extra +1 from the range).'] },
    infinite_true: { cat: 'loops', sev: 'warning', concept: C.endless,
      title: () => 'Loop that may never end',
      what: () => 'This loop is set to run forever (its condition is always true), and I could not find a break, return or exit after it. If that is correct, the program will never stop on its own.',
      hints: () => ['Under what situation should this loop stop?',
        'A loop that is always true needs some way out inside the body.',
        'Add a check inside the loop that uses break (or return) when the stopping situation happens.'] },
    infinite_while_var: { cat: 'loops', sev: 'warning', concept: C.endless,
      title: () => 'Loop condition never changes',
      what: x => `The condition of this loop uses ${x.vars}, but I could not find any line after it that changes ${x.vars.indexOf(',') > -1 ? 'them' : 'it'}. If nothing changes, the condition stays true and the loop runs forever. I have not run the code, so please double-check.`,
      hints: () => ['Trace the loop on paper. After one pass, what is different about the condition?',
        'Something inside the loop has to move the condition toward becoming false, like a counter going up.',
        'Add a line inside the loop that updates the variable used in the condition.'] },
    array_bounds: { cat: 'loops', sev: 'error', concept: C.bounds,
      title: () => 'Position is outside the array',
      what: x => x.kind === 'loop'
        ? `The array "${x.name}" has size ${x.n}, so valid positions are 0 to ${x.n - 1}. This loop counts up to ${x.n} (using <=) and the body uses it as an index, so the last pass goes past the end.`
        : `The array "${x.name}" has ${x.n} ${x.n === 1 ? 'item' : 'items'}, so valid positions are 0 to ${x.n - 1}. This line uses position ${x.idx}, which does not exist.`,
      hints: () => ['How many items does the array have? Write down their positions starting from 0.',
        'The last valid position is always one less than the size.',
        'Use a position inside the valid range, or make the array bigger / the loop stop earlier.'] },
    input_string: { cat: 'types', sev: 'error', concept: C.types,
      title: () => 'input() gives text, not a number',
      what: x => `The variable "${x.name}" came from input(), which always returns text (a string). This line uses it as if it were a number, which raises a TypeError.`,
      hints: () => ['What type of value does input() give back, even if the person types 5?',
        'You cannot add or compare text with a number.',
        'Convert the text to a number with int() (or float() for decimals) before using it in maths.'] },
    str_plus_int: { cat: 'types', sev: 'error', concept: C.types,
      title: () => 'Joining text and a number with +',
      what: () => 'This line adds a piece of text and a number with +. Python will not do that automatically, so it raises a TypeError.',
      hints: () => ['What kinds of values are on each side of the +?',
        'Python only joins text with text, and adds numbers with numbers.',
        'Convert the number to text with str() before joining, or use an f-string.'] },
    type_literal: { cat: 'types', sev: 'error', concept: C.typematch,
      title: () => 'Value does not match the variable type',
      what: x => x.detail,
      hints: () => ['Look at the type written before the variable name. What kind of value does it hold?',
        'Compare that with the value on the right of the = sign.',
        'Either change the variable type to match the value, or change the value to match the type.'] },
    length_call: { cat: 'usage', sev: 'error', concept: C.lengthc,
      title: x => 'Wrong way to read the length',
      what: x => x.kind === 'js' ? 'In JavaScript, length is a property of strings and arrays, not a function. Writing length() tries to call a number as if it were a function, which throws a TypeError.'
        : x.kind === 'java_array' ? `"${x.name}" is an array. In Java, arrays use the property .length without parentheses. Only Strings use .length().`
        : `"${x.name}" is a String. In Java, Strings use the method .length() with parentheses. Only arrays use .length.`,
      hints: () => ['Is the thing you are measuring an array or a String (text)?',
        'Some "length" values are read as a property, others are called as a method.',
        'Add or remove the parentheses so it matches what you are measuring.'] },
    append_assign: { cat: 'usage', sev: 'error', concept: C.returns,
      title: () => 'Assigning the result of a method that returns nothing',
      what: x => x.lang === 'python' ? 'List methods like append() change the list in place and return None. Writing nums = nums.append(...) replaces your list with None.'
        : 'Methods like push() or forEach() do not give back the array. push returns the new length and forEach returns undefined, so assigning the result back overwrites your array.',
      hints: () => ['What value do you expect the method to give back?',
        'This method changes the list itself. It does not hand a new list back.',
        'Call the method on its own line without the "name =" in front of it.'] },
    const_reassign: { cat: 'usage', sev: 'error', concept: C.constc,
      title: () => 'Changing a const variable',
      what: x => `"${x.name}" was created with const on line ${x.declLine}, so it cannot be given a new value. Changing it on this line throws a TypeError.`,
      hints: () => ['Look at how this variable was first created. What keyword was used?',
        'const means the variable can only be assigned once.',
        'If the value needs to change, create the variable with let instead of const.'] },
    undefined_variable: { cat: 'usage', sev: 'warning', concept: C.undefinedVar,
      title: x => `"${x.name}" may be an undefined variable`,
      what: x => `I found "${x.name}" being used on this line, but I could not find a declaration for that exact name. It is very similar to the declared variable "${x.suggestion}" (line ${x.declLine}), so this may be a spelling mistake. JavaScript treats different names as different variables.`,
      hints: () => ['Compare the spelling of this name with the variable names you declared above.',
        'Even a one-letter difference creates a completely different variable name.',
        'If you meant to use the similar declared variable, change this name so it matches exactly.'] },
    missing_self: { cat: 'usage', sev: 'error', concept: C.selfc,
      title: () => 'Method has no self parameter',
      what: () => 'This method is defined inside a class but its parentheses are empty. Python passes the object in automatically as the first argument, so calling it raises a TypeError.',
      hints: () => ['When you call this method on an object, what does Python send along automatically?',
        'The method needs a parameter to receive it. By convention it is called self.',
        'Add self inside the parentheses of the method definition.'] },
    indent_missing: { cat: 'indentation', sev: 'error', concept: C.indent,
      title: () => 'Block has no indented body',
      what: x => x.eof ? 'This line ends with a colon, so Python expects an indented block after it, but the file ends.'
        : 'This line ends with a colon, so Python expects the next line to be indented further. It is not.',
      hints: () => ['Compare the spaces at the start of this line with the line after it.',
        'Everything that belongs to a block must be pushed in (indented) more than the line that starts it.',
        'Indent the body lines by 4 spaces relative to the line ending in a colon.'] },
    indent_unexpected: { cat: 'indentation', sev: 'error', concept: C.indent,
      title: () => 'Unexpected indentation',
      what: () => 'This line is indented more than the line before it, but the line before it did not start a new block (it does not end with a colon).',
      hints: () => ['Does the line above this one end with a colon?',
        'Only lines after a colon should be indented further.',
        'Line this one up with the line above it (remove the extra spaces).'] },
    indent_mismatch: { cat: 'indentation', sev: 'error', concept: C.indent,
      title: () => 'Indentation does not match any earlier level',
      what: () => 'This line steps back to an indentation that no earlier block used, so Python cannot tell which block it belongs to.',
      hints: () => ['Count the spaces at the start of this line and the lines above it.',
        'When you step back out of a block, you must return to exactly the same indentation as an earlier line.',
        'Add or remove spaces so this line lines up with the block it belongs to.'] },
    indent_mixed: { cat: 'indentation', sev: 'warning', concept: C.indent,
      title: () => 'Tabs and spaces are mixed',
      what: () => 'Some lines in your code are indented with tabs and others with spaces. They can look the same on screen, but Python may raise a TabError.',
      hints: () => ['You cannot see the difference by eye. Which keys did you use to indent?',
        'Pick one style for the whole file. Spaces (4 per level) are the usual choice.',
        'Re-indent the lines using only spaces.'] },
    missing_std: { cat: 'setup', sev: 'error', concept: C.setup,
      title: x => `"${x.name}" needs std::`,
      what: x => `The name "${x.name}" lives in the std namespace, but I could not find "using namespace std;" or "std::" in front of it.`,
      hints: () => ['Where does this name come from? Which library?',
        'Names from the standard library live inside a group called std.',
        'Either write std:: in front of the name, or add a using namespace std; line near the top.'] },
    missing_include: { cat: 'setup', sev: 'error', concept: C.setup,
      title: x => x.lang === 'python' ? `Module "${x.name}" is used but not imported`
        : x.lang === 'java' ? `${x.name} is used but not imported` : 'Header is not included',
      what: x => x.lang === 'python' ? `Line uses "${x.name}." but I could not find an import for it, so Python will say the name is not defined.`
        : x.lang === 'java' ? `${x.name} comes from ${x.pkg}, but I could not find an import for it, so Java will not recognize the name.`
        : `This code uses ${x.name}, but I could not find the matching #include line.`,
      hints: () => ['Where does this tool come from? Is it built into the language, or part of a library?',
        'Library tools must be brought in at the top of the file before they are used.',
        'Add the import / include line for it at the top of your file.'] },
    div_zero: { cat: 'math', sev: 'error', concept: C.math,
      title: () => 'Dividing by zero',
      what: x => `This line divides by the number 0. ${x.lang === 'python' ? 'Python raises ZeroDivisionError.' : x.lang === 'java' ? 'With whole numbers Java throws an ArithmeticException.' : x.lang === 'cpp' ? 'In C++ this is undefined behaviour and may crash.' : 'JavaScript does not crash but returns Infinity or NaN, which is almost never intended.'}`,
      hints: () => ['What number is on the right of the / or % sign?',
        'Nothing can be divided by zero.',
        'Use a non-zero divisor, or check the value is not zero before dividing.'] }
  };

  /* ---------- Helpers ---------- */
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function oneEditApart(a, b) {
    if (a === b || Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else { i++; j++; }
    }
    if (i < a.length || j < b.length) edits++;
    return edits === 1;
  }
  const indentOf = s => s.match(/^[ \t]*/)[0].replace(/\t/g, '    ').length;
  const balance = s => { let d = 0; for (const ch of s) { if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) d--; } return d; };
  const stripParens = s => { let c = s, prev; do { prev = c; c = c.replace(/\([^()]*\)/g, ''); } while (c !== prev); return c; };
  const hasAssign = (cond, js) => { let c = cond; if (js) c = c.replace(/[=!]==/g, ''); c = c.replace(/=>/g, '').replace(/[=!<>:+\-*\/%&|^]=/g, ''); return c.includes('='); };
  const countItems = inner => { if (!inner.trim()) return 0; let d = 0, c = 0; for (const ch of inner) { if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) d--; else if (ch === ',' && d === 0) c++; } return inner.trim().endsWith(',') ? c : c + 1; };
  function condAfter(s, re) {
    const m = re.exec(s); if (!m) return null;
    let i = m.index + m[0].length, d = 1, out = '';
    for (; i < s.length; i++) { const ch = s[i]; if (ch === '(') d++; else if (ch === ')') { d--; if (!d) break; } out += ch; }
    return out;
  }

  /* Remove comments and blank out string contents so patterns match code only. */
  function sanitize(code, lang) {
    const py = lang === 'python';
    const lines = [], unclosed = [];
    let cur = '', ln = 1, i = 0, mode = 'code', q = '', strLine = 0, triLine = 0;
    const n = code.length;
    while (i < n) {
      const c = code[i], d = code[i + 1], e = code[i + 2];
      if (c === '\r') { i++; continue; }
      if (c === '\n') {
        if (mode === 'line') mode = 'code';
        else if (mode === 'str' && q !== '`') { unclosed.push(strLine); mode = 'code'; }
        lines.push(cur); cur = ''; ln++; i++; continue;
      }
      if (mode === 'line') { i++; continue; }
      if (mode === 'block') { if (c === '*' && d === '/') { mode = 'code'; i += 2; } else i++; continue; }
      if (mode === 'tri') {
        if (c === q && d === q && e === q) { mode = 'code'; if (ln > triLine) cur = ''; else cur += q + q + q; i += 3; }
        else { cur += ' '; i++; }
        continue;
      }
      if (mode === 'str') {
        if (c === '\\' && d !== '\n') { cur += '  '; i += 2; continue; }
        if (c === q) { mode = 'code'; cur += q; i++; continue; }
        cur += ' '; i++; continue;
      }
      if (py) {
        if (c === '#') { mode = 'line'; i++; continue; }
        if ((c === '"' || c === "'") && d === c && e === c) { mode = 'tri'; q = c; triLine = ln; cur += c + c + c; i += 3; continue; }
      } else {
        if (c === '/' && d === '/') { mode = 'line'; i += 2; continue; }
        if (c === '/' && d === '*') { mode = 'block'; i += 2; continue; }
      }
      if (c === '"' || c === "'" || (c === '`' && lang === 'javascript')) { mode = 'str'; q = c; strLine = ln; cur += c; i++; continue; }
      cur += c; i++;
    }
    if (mode === 'str' && q !== '`') unclosed.push(strLine);
    lines.push(cur);
    return { lines, unclosed };
  }

  const NEED_SEMI = {
    java: /^(?:import\s+[\w.*]+|package\s+[\w.]+|System\.out\.print(?:ln|f)?\s*\(.*\)|return\b.*|break|continue|(?:(?:public|private|protected|static|final)\s+)*(?:int|double|float|long|short|byte|char|boolean|String|var)\s+\w+(?:\s*=.*)?|\w+(?:\[[^\]]*\])?\s*(?:=|\+=|-=|\*=|\/=)[^=].*|\w+\s*(?:\+\+|--))$/,
    cpp: /^(?:using\s+namespace\s+[\w:]+|(?:std::)?(?:cout|cin|cerr)\s*(?:<<|>>).*|return\b.*|break|continue|(?:const\s+)?(?:int|double|float|long|short|char|bool|string|auto|size_t|unsigned)\s+\w+(?:\s*=.*)?|\w+(?:\[[^\]]*\])?\s*(?:=|\+=|-=|\*=|\/=)[^=].*|\w+\s*(?:\+\+|--))$/
  };
  const PY_HEADER = /^(?:if|elif|else|for|while|def|class|try|except|finally|with|async\s+def|async\s+for|async\s+with)\b/;
  const JAVA_IMPORTS = { Scanner: 'java.util.Scanner', ArrayList: 'java.util.ArrayList', HashMap: 'java.util.HashMap', Arrays: 'java.util.Arrays', List: 'java.util.List', Random: 'java.util.Random', Map: 'java.util.Map' };
  const PY_MODULES = ['math', 'random', 'sys', 'os', 'time', 'json', 'datetime'];

  const CHECKS = {
    common: ['Matching brackets, parentheses and quotes', 'Division by a literal zero'],
    javascript: ['A syntax check using the browser\'s own JavaScript parser (your code is compiled, never run)', 'Using = or == where === is safer, and comparing with NaN', 'Wrong use of .length(), const reassignment and push() results', 'Off-by-one loop limits and loops that never end'],
    python: ['Missing colons and indentation problems', 'Python 2 style print, i++ and "else if"', 'input() used as a number and text + number', 'Off-by-one ranges, list index limits and loops that never end', 'Missing imports and wrong use of list methods like append()'],
    java: ['Missing semicolons', '= instead of == in conditions, and == on Strings', 'Array index limits, .length vs .length() and off-by-one loops', 'Type mismatches such as int x = 3.5 and missing imports'],
    cpp: ['Missing semicolons', '= instead of == in conditions', 'Array index limits and off-by-one loops', 'Missing std:: or #include and type mismatches']
  };

  /* ---------- Main analysis ---------- */
  function analyze(code, lang) {
    const text = String(code).replace(/\r\n?/g, '\n');
    const orig = text.split('\n');
    const san = sanitize(text, lang);
    const L = san.lines;
    const joined = L.join('\n');
    const found = [], seen = new Set();
    const add = (id, line, extra) => {
      const k = id + ':' + line; if (seen.has(k)) return;
      seen.add(k); found.push({ id, line, extra: Object.assign({ lang }, extra || {}) });
    };
    const nextNonBlank = r => { for (let k = r + 1; k < L.length; k++) if (L[k].trim()) return L[k].trim(); return ''; };

    /* brackets */
    const stack = [], pairs = { ')': '(', ']': '[', '}': '{' };
    let bIssue = null;
    outer: for (let r = 0; r < L.length; r++) {
      for (const ch of L[r]) {
        if ('([{'.includes(ch)) stack.push({ ch, line: r + 1 });
        else if (pairs[ch]) {
          const top = stack.pop();
          if (!top) { bIssue = { kind: 'extra', ch, line: r + 1 }; break outer; }
          if (top.ch !== pairs[ch]) { bIssue = { kind: 'mismatch', ch, open: top, line: r + 1 }; break outer; }
        }
      }
    }
    if (!bIssue && stack.length) { const top = stack[stack.length - 1]; bIssue = { kind: 'open', ch: top.ch, line: top.line }; }
    if (bIssue) add('bracket', bIssue.line, bIssue);
    san.unclosed.forEach(ln => add('unclosed_string', ln));

    /* JavaScript: let the real parser check syntax (compile only, never run) */
    if (lang === 'javascript' && !bIssue && !san.unclosed.length && !/^\s*(import|export)\s/m.test(text)) {
      try { new Function(text); } catch (e) {
        if (e instanceof SyntaxError && !/await/.test(e.message)) add('js_parser', null, { msg: e.message });
      }
    }

    /* pass 1: collect declarations */
    const decl = { consts: {}, inputs: {}, sizes: {}, arrays: {}, strings: {}, lists: {} };
    for (let r = 0; r < L.length; r++) {
      const t = L[r].trim(); if (!t) continue; const no = r + 1; let m;
      if (lang === 'javascript' && (m = t.match(/^(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*=/))) { if (!decl.consts[m[1]]) decl.consts[m[1]] = no; }
      if (lang === 'python') {
        if ((m = t.match(/^(\w+)\s*=\s*input\s*\(/)) && !decl.inputs[m[1]]) decl.inputs[m[1]] = no;
        if ((m = t.match(/^(\w+)\s*=\s*\[(.*)\]\s*$/))) decl.lists[m[1]] = { line: no, n: countItems(m[2]) };
      }
      if (lang === 'java') {
        if ((m = t.match(/\b(\w+)\s*=\s*new\s+\w+\s*\[\s*(\d+)\s*\]/))) decl.sizes[m[1]] = { line: no, n: +m[2] };
        const re = /\b(?:int|double|char|String|float|long|boolean|byte|short)\s*\[\s*\]\s*(\w+)|\b(?:int|double|char|String|float|long|boolean|byte|short)\s+(\w+)\s*\[\s*\]/g; let a;
        while ((a = re.exec(t))) decl.arrays[a[1] || a[2]] = true;
        const sm = t.match(/\bString\s+(\w+)\s*(?:=|;|,|\))/); if (sm) decl.strings[sm[1]] = true;
      }
      if (lang === 'cpp' && (m = t.match(/\b(?:int|double|char|float|long|bool|string)\s+(\w+)\s*\[\s*(\d+)\s*\]/))) decl.sizes[m[1]] = { line: no, n: +m[2] };
    }

    /* pass 2: line by line */
    let tabLine = 0, spaceLine = 0, loose = false;
    for (let r = 0; r < L.length; r++) {
      const s = L[r], t = s.trim(), no = r + 1; let m;
      const lead = (orig[r] || '').match(/^[ \t]*/)[0];
      if (lang === 'python' && lead) { if (/\t/.test(lead) && / /.test(lead)) { if (!tabLine) tabLine = no; } else if (/\t/.test(lead)) { if (!tabLine) tabLine = no; } else if (!spaceLine) spaceLine = no; }
      if (!t) continue;

      /* division by zero (all languages) */
      if (/(\/\/?|%)\s*0(?![\d.\w])/.test(s)) add('div_zero', no);

      /* assignment inside condition */
      if (lang === 'python') {
        if ((m = t.match(/^(if|elif|while)\b(.*)$/))) {
          const cond = stripParens(m[2].replace(/:\s*$/, ''));
          if (hasAssign(cond, false)) add('assign_in_condition', no);
        }
      } else {
        const cond = condAfter(t, /\b(?:if|while)\s*\(/);
        if (cond !== null && hasAssign(stripParens(cond), lang === 'javascript')) add('assign_in_condition', no);
      }

      /* off-by-one */
      if (lang === 'python') {
        if ((m = t.match(/range\(\s*(?:0\s*,\s*)?len\(([^()]*)\)\s*\+\s*1\s*\)/))) add('off_by_one', no, { detail: `range(len(${m[1].trim()}) + 1)` });
        else if ((m = t.match(/^while\s+\w+\s*<=\s*len\(([^()]*)\)/))) add('off_by_one', no, { detail: `<= len(${m[1].trim()})` });
      } else {
        if ((m = t.match(/\b(?:for|while)\s*\(.*?\w+\s*<=\s*([\w.\[\]]+\.(?:length|size)\b(?:\s*\(\s*\))?)/))) add('off_by_one', no, { detail: `<= ${m[1].replace(/\s+/g, '')}` });
      }

      /* infinite loops */
      if (/^\s*while\s*\(?\s*(true|True|1)\s*\)?\s*:?\s*\{?\s*$/.test(s) || /^\s*for\s*\(\s*;\s*;\s*\)/.test(s)) {
        if (!L.slice(r + 1).some(x => /\b(break|return|exit|raise|throw|quit)\b/.test(x))) add('infinite_true', no);
      } else if ((m = s.match(/^\s*while\s*\(?(.*)$/)) && /^\s*while\s*\(?\s*[A-Za-z_]\w*\s*(?:<=|>=|<|>|!=)/.test(s)) {
        let cond = m[1].replace(/[:{]\s*$/, '').replace(/\)\s*$/, '');
        cond = cond.replace(/\blen\(/g, '(').replace(/\.(?:length|size)\s*(\(\s*\))?/g, '');
        if (!/\w\s*\(/.test(cond)) {
          const stop = new Set(['and', 'or', 'not', 'true', 'false', 'True', 'False', 'None', 'null', 'while']);
          const ids = (cond.replace(/\.\w+/g, '').match(/[A-Za-z_]\w*/g) || []).filter(w => !stop.has(w));
          const rest = L.slice(r + 1).join('\n');
          if (ids.length && !ids.some(v => new RegExp('\\b' + v + '\\s*(?:\\+\\+|--|[-+*/%]?=(?![=>]))|(?:\\+\\+|--)\\s*' + v + '\\b').test(rest))) {
            add('infinite_while_var', no, { vars: [...new Set(ids)].map(v => `"${v}"`).join(', ') });
          }
        }
      }

      /* language specific */
      if (lang === 'javascript') {
        if (/\.length\s*\(/.test(s)) add('length_call', no, { kind: 'js' });
        if (!loose && /(?:^|[^=!<>])==(?!=)|!=(?!=)/.test(s)) { loose = true; add('loose_equal_js', no); }
        if (/[=!]==?\s*NaN\b|\bNaN\s*[=!]==?/.test(s)) add('nan_compare', no);
        if (/\b(\w+)\s*=\s*\1\.(?:push|unshift|forEach)\s*\(/.test(s)) add('append_assign', no);
      }

      if (lang === 'python') {
        if (PY_HEADER.test(t) && !t.includes(':') && balance(t) === 0 && !/[\\,]\s*$/.test(t)) add('missing_colon', no);
        if (/^print\s+(?![=(),.\]])\S/.test(t)) add('py2_print', no);
        if (/[A-Za-z_]\w*\s*(?:\+\+|--)\s*$/.test(t)) add('incr_py', no);
        if (/^else\s+if\b/.test(t)) add('else_if_py', no);
        if (/(["'])\s*\1\s*\+\s*[0-9]|[0-9]\s*\+\s*(["'])\s*\2/.test(s)) add('str_plus_int', no);
        if (/^(\w+)\s*=\s*\1\.(?:append|extend|sort|reverse|insert|remove|clear)\s*\(/.test(t)) add('append_assign', no);
      }

      if (lang === 'java' || lang === 'cpp') {
        /* missing semicolon */
        const last = t.slice(-1);
        if (NEED_SEMI[lang].test(t) && !';{},(&|+-*/=?:<>.'.includes(last) && balance(t) === 0 && !t.startsWith('#')) {
          const nx = nextNonBlank(r);
          if (!/^(?:[.+\-*\/&|?:)<>=,]|\|\||&&)/.test(nx)) add('missing_semicolon', no);
        }
        /* literal index past array size */
        for (const name in decl.sizes) {
          const d = decl.sizes[name];
          if (no > d.line) {
            const re = new RegExp('\\b' + name + '\\s*\\[\\s*(\\d+)\\s*\\]', 'g'); let a;
            while ((a = re.exec(s))) { if (+a[1] >= d.n) { add('array_bounds', no, { kind: 'index', name, n: d.n, idx: +a[1] }); break; } }
          }
        }
        /* for loop counting up to array size with <= */
        if ((m = t.match(/^for\s*\(.*?\b(\w+)\s*<=\s*(\d+)\s*;/))) {
          for (const name in decl.sizes) {
            if (decl.sizes[name].n === +m[2] && L.slice(r, r + 4).some(x => new RegExp('\\b' + name + '\\s*\\[\\s*' + m[1] + '\\s*\\]').test(x))) { add('array_bounds', no, { kind: 'loop', name, n: +m[2] }); break; }
          }
        }
        /* type literal mismatch */
        if (/\b(?:int|long|short|byte)\s+\w+\s*=\s*"/.test(s)) add('type_literal', no, { detail: 'A whole-number variable (int) is being given a piece of text. Numbers and text are different types and cannot be mixed like this.' });
        else if (/\b(?:String|string)\s+\w+\s*=\s*-?\d+(?:\.\d+)?\s*;/.test(s)) add('type_literal', no, { detail: 'A text variable is being given a plain number. A number is not text, so it must be written as text (inside quotes) or stored in a number variable.' });
        else if (lang === 'java' && /\b(?:int|long|short|byte)\s+\w+\s*=\s*-?\d*\.\d+\s*[;,]/.test(s)) add('type_literal', no, { detail: 'An int holds whole numbers only, but this line gives it a decimal value. Java refuses because the part after the decimal point would be lost.' });
      }

      if (lang === 'java') {
        if (/(==|!=)\s*"|"\s*(==|!=)/.test(s)) add('string_eq_java', no);
        for (const name in decl.arrays) if (!decl.strings[name] && new RegExp('\\b' + name + '\\.length\\s*\\(').test(s)) add('length_call', no, { kind: 'java_array', name });
        for (const name in decl.strings) if (!decl.arrays[name] && new RegExp('\\b' + name + '\\.length\\b(?!\\s*\\()').test(s)) add('length_call', no, { kind: 'java_string', name });
      }
    }

    /* tabs mixed with spaces */
    if (lang === 'python' && tabLine && spaceLine) add('indent_mixed', tabLine);

    /* Python: indentation structure and methods without self */
    if (lang === 'python') {
      let depth = 0, cont = false, reported = false, prevHeader = null;
      const levels = [0];
      let pendingClass = false, methodIndent = null, inClass = false;
      for (let r = 0; r < L.length; r++) {
        const s = L[r], startDepth = depth; depth = Math.max(0, depth + balance(s));
        const blank = !s.trim(), wasCont = cont;
        if (!blank) cont = /\\\s*$/.test(s);
        if (blank || startDepth > 0 || wasCont) continue;
        const ind = indentOf(s), t = s.trim();
        if (!reported) {
          if (prevHeader) {
            if (ind <= prevHeader.ind) { add('indent_missing', prevHeader.line); reported = true; } else levels.push(ind);
          } else {
            const top = levels[levels.length - 1];
            if (ind > top) { add('indent_unexpected', r + 1); reported = true; }
            else { while (levels.length > 1 && levels[levels.length - 1] > ind) levels.pop(); if (levels[levels.length - 1] !== ind) { add('indent_mismatch', r + 1); reported = true; } }
          }
        }
        /* a header with a forgotten colon still starts a block, so its body is not reported as "unexpected" */
        prevHeader = (PY_HEADER.test(t) && (/:\s*$/.test(t) || (!t.includes(':') && balance(t) === 0))) ? { ind, line: r + 1 } : null;
        /* self check */
        if (/^class\s/.test(t) && ind === 0) { inClass = true; pendingClass = true; methodIndent = null; continue; }
        if (pendingClass) { methodIndent = ind; pendingClass = false; }
        if (ind === 0 && !t.startsWith('@')) inClass = false;
        if (inClass && ind > 0 && ind === methodIndent && /^def\s+\w+\s*\(\s*\)\s*:/.test(t)) {
          let deco = false;
          for (let k = r - 1; k >= 0 && k >= r - 2; k--) if (/^\s*@(?:staticmethod|classmethod)/.test(L[k])) deco = true;
          if (!deco) add('missing_self', r + 1);
        }
      }
      if (!reported && prevHeader) add('indent_missing', prevHeader.line, { eof: true });
    }

    /* Python: input() variables used as numbers */
    for (const name in decl.inputs) {
      if (new RegExp('\\b' + name + '\\s*=\\s*(?:int|float|eval)\\s*\\(').test(joined)) continue;
      const re = new RegExp('\\b' + name + '\\s*(?:\\+|-|\\/|%|<=|>=|<|>)\\s*[0-9]|[0-9.]\\s*(?:\\+|-|\\/|<|>)\\s*' + name + '\\b|range\\(\\s*' + name + '\\s*\\)');
      for (let r = decl.inputs[name]; r < L.length; r++) { if (re.test(L[r])) { add('input_string', r + 1, { name }); break; } }
    }

    /* Python: list index beyond literal list size */
    for (const name in decl.lists) {
      const d = decl.lists[name];
      const decls = L.filter(x => new RegExp('^\\s*' + name + '\\s*=').test(x)).length;
      if (decls !== 1 || new RegExp('\\b' + name + '\\s*(?:\\.(?:append|extend|insert)\\s*\\(|\\+=)').test(joined)) continue;
      const re = new RegExp('\\b' + name + '\\s*\\[\\s*(\\d+)\\s*\\]');
      for (let r = d.line; r < L.length; r++) { const a = re.exec(L[r]); if (a && +a[1] >= d.n) { add('array_bounds', r + 1, { kind: 'index', name, n: d.n, idx: +a[1] }); break; } }
    }

    /* JavaScript: const reassigned */
    for (const name in decl.consts) {
      if ((joined.match(new RegExp('\\b(?:let|var|const)\\s+' + esc(name) + '(?![\\w$])', 'g')) || []).length !== 1) continue;
      const re = new RegExp('^\\s*' + esc(name) + '\\s*(?:\\+\\+|--|[-+*/%]?=(?![=>]))|^\\s*(?:\\+\\+|--)\\s*' + esc(name) + '(?![\\w$])');
      for (let r = decl.consts[name]; r < L.length; r++) { if (re.test(L[r])) { add('const_reassign', r + 1, { name, declLine: decl.consts[name] }); break; } }
    }

    /* JavaScript: catch likely one-character typos of declared variables.
       This is intentionally a warning, not a full undefined-name checker. */
    if (lang === 'javascript') {
      const declared = new Map();
      const addDeclared = (name, line) => { if (name && !declared.has(name)) declared.set(name, line); };
      for (let r = 0; r < L.length; r++) {
        const line = L[r]; let m;
        const declRe = /\b(?:let|const|var)\s+([A-Za-z_$][\w$]*)/g;
        while ((m = declRe.exec(line))) addDeclared(m[1], r + 1);
        const fnRe = /\bfunction\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/g;
        while ((m = fnRe.exec(line))) {
          addDeclared(m[1], r + 1);
          for (const param of m[2].match(/[A-Za-z_$][\w$]*/g) || []) addDeclared(param, r + 1);
        }
        const arrowRe = /(?:\(([^()]*)\)|\b([A-Za-z_$][\w$]*))\s*=>/g;
        while ((m = arrowRe.exec(line))) for (const param of (m[1] || m[2] || '').match(/[A-Za-z_$][\w$]*/g) || []) addDeclared(param, r + 1);
        const classRe = /\bclass\s+([A-Za-z_$][\w$]*)/g;
        while ((m = classRe.exec(line))) addDeclared(m[1], r + 1);
      }
      const jsWords = new Set(('await break case catch class const continue debugger default delete do else export extends false finally for function if import in instanceof let new null return super switch this throw true try typeof var void while with yield async of').split(' '));
      const jsGlobals = new Set(('Array Boolean Date Error JSON Math Number Object Promise RegExp String Symbol BigInt Map Set WeakMap WeakSet Intl Reflect Proxy URL URLSearchParams console window document globalThis NaN Infinity undefined parseInt parseFloat isNaN setTimeout setInterval clearTimeout clearInterval require module exports').split(' '));
      for (let r = 0; r < L.length; r++) {
        const line = L[r];
        const ids = /[A-Za-z_$][\w$]*/g; let m;
        while ((m = ids.exec(line))) {
          const name = m[0], start = m.index, end = start + name.length;
          if (declared.has(name) || jsWords.has(name) || jsGlobals.has(name)) continue;
          const before = line.slice(0, start), after = line.slice(end);
          const prev = before.match(/\S\s*$/)?.[0]?.trim() || '';
          const next = after.match(/^\s*(\S)/)?.[1] || '';
          if (prev === '.' || next === '(' || next === ':' || (prev === '' && /^\s*(?:let|const|var|function|class)\b/.test(line))) continue;
          // Only inspect likely value/reference positions, not arbitrary identifiers.
          const valuePosition = ['(', ',', '=', '+', '-', '*', '/', '%', '!', '?', ':', '[', '{', '>','<'].includes(prev) ||
            /\breturn\s*$/.test(before) || /^\s*$/.test(after);
          if (!valuePosition) continue;
          for (const [suggestion, declLine] of declared) {
            if (oneEditApart(name, suggestion)) {
              add('undefined_variable', r + 1, { name, suggestion, declLine });
              break;
            }
          }
        }
      }
    }

    /* setup: imports / includes / std */
    if (lang === 'cpp') {
      const usingNS = /using\s+namespace\s+std\b/.test(joined);
      const first = (re) => { for (let r = 0; r < L.length; r++) if (re.test(L[r])) return r + 1; return 0; };
      if (!usingNS) {
        for (const name of ['cout', 'cin', 'endl', 'cerr']) { const ln = first(new RegExp('(?:^|[^:\\w.])' + name + '\\b')); if (ln) { add('missing_std', ln, { name }); break; } }
        const v = first(/(?:^|[^:\w.])(?:vector|map|set|pair)\s*</); if (v) add('missing_std', v, { name: L[v - 1].match(/(?:vector|map|set|pair)\s*</)[0].replace('<', '').trim() });
        const sd = first(/(?:^|[^:\w.])string\s+\w/); if (sd) add('missing_std', sd, { name: 'string' });
      }
      if (!/<iostream>|<bits\/stdc\+\+\.h>/.test(joined)) { const ln = first(/\b(?:cout|cin|cerr|endl)\b/); if (ln) add('missing_include', ln, { name: 'cout / cin', header: '<iostream>' }); }
      if (!/<vector>|<bits\/stdc\+\+\.h>/.test(joined)) { const ln = first(/\bvector\s*</); if (ln) add('missing_include', ln, { name: 'vector', header: '<vector>' }); }
    }
    if (lang === 'java') {
      for (const name in JAVA_IMPORTS) {
        const pkg = JAVA_IMPORTS[name];
        if (new RegExp('import\\s+java\\.util\\.(?:' + name + '|\\*)\\s*;?').test(joined)) continue;
        for (let r = 0; r < L.length; r++) { if (new RegExp('(?:^|[^\\w.])' + name + '\\b').test(L[r]) && !/^\s*import\b/.test(L[r])) { add('missing_include', r + 1, { name, pkg }); break; } }
      }
    }
    if (lang === 'python') {
      for (const mod of PY_MODULES) {
        if (new RegExp('^\\s*(?:import\\s+[^\\n]*\\b' + mod + '\\b|from\\s+' + mod + '\\b)', 'm').test(joined)) continue;
        if (new RegExp('^\\s*' + mod + '\\s*=', 'm').test(joined)) continue;
        for (let r = 0; r < L.length; r++) { if (new RegExp('(?:^|[^.\\w])' + mod + '\\.\\w').test(L[r])) { add('missing_include', r + 1, { name: mod }); break; } }
      }
    }

    /* build issues */
    const val = (v, x) => typeof v === 'function' ? v(x) : v;
    let issues = found.map(f => {
      const tpl = T[f.id], x = Object.assign({ line: f.line }, f.extra);
      return {
        id: f.id + '-' + (f.line || 0), key: f.id, line: f.line,
        evidence: f.line ? (orig[f.line - 1] || '').replace(/\t/g, '    ').trimEnd().slice(0, 160) : null,
        sev: val(tpl.sev, x), cat: tpl.cat, catLabel: CAT_LABELS[tpl.cat],
        title: val(tpl.title, x), what: val(tpl.what, x), hints: val(tpl.hints, x), concept: tpl.concept
      };
    });
    const per = {};
    issues = issues.filter(i => { per[i.key] = (per[i.key] || 0) + 1; return per[i.key] <= 2; });
    issues.sort((a, b) => (a.sev === b.sev ? 0 : a.sev === 'error' ? -1 : 1) || (a.line || 0) - (b.line || 0));
    issues = issues.slice(0, 12);

    return { lang, langLabel: LANGS[lang], lineCount: orig.length, issues, checks: CHECKS.common.concat(CHECKS[lang] || []) };
  }

  function stripped(code, lang) { return sanitize(String(code).replace(/\r\n?/g, '\n'), lang).lines.join('\n'); }

  const api = { analyze, stripped, LANGS, CAT_LABELS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AICodeAnalyzer = api;
})(typeof window !== 'undefined' ? window : globalThis);
