export interface InputProcessingResult {
  originalInput: string;
  normalizedInput: string;
  identifiedPhrases: Array<{ phrase: string; mappedTo: string }>;
  transformations: string[];
}

export function processInput(input: string): InputProcessingResult {
  const originalInput = input.trim();
  let text = originalInput;
  const transformations: string[] = [];
  const identifiedPhrases: Array<{ phrase: string; mappedTo: string }> = [];

  transformations.push(`Original input received: "${originalInput}"`);

  // Remove trailing question marks or periods
  if (text.endsWith('?') || text.endsWith('.')) {
    text = text.slice(0, -1).trim();
    transformations.push('Removed terminal punctuation (? or .)');
  }

  // Synonym & phrase map for numbers written as words
  const numberWordMap: Record<string, string> = {
    'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5',
    'six': '6', 'seven': '7', 'eight': '8', 'nine': '9', 'ten': '10'
  };

  // Convert phrases like "top five" -> "top 5"
  for (const [word, digit] of Object.entries(numberWordMap)) {
    const topRegex = new RegExp(`\\btop\\s+${word}\\b`, 'gi');
    if (topRegex.test(text)) {
      text = text.replace(topRegex, `top ${digit}`);
      identifiedPhrases.push({ phrase: `top ${word}`, mappedTo: `top ${digit}` });
      transformations.push(`Mapped numeral phrase "top ${word}" to "top ${digit}"`);
    }
    const limitRegex = new RegExp(`\\bfirst\\s+${word}\\b`, 'gi');
    if (limitRegex.test(text)) {
      text = text.replace(limitRegex, `top ${digit}`);
      identifiedPhrases.push({ phrase: `first ${word}`, mappedTo: `top ${digit}` });
      transformations.push(`Mapped numeral phrase "first ${word}" to "top ${digit}"`);
    }
  }

  // Common operator phrase mappings
  const phraseMappings: Array<[RegExp, string, string]> = [
    [/\bis greater than or equal to\b/gi, '>=', 'is greater than or equal to -> >='],
    [/\bis less than or equal to\b/gi, '<=', 'is less than or equal to -> <='],
    [/\bat least\b/gi, '>=', 'at least -> >='],
    [/\batleast\b/gi, '>=', 'atleast -> >='],
    [/\bat most\b/gi, '<=', 'at most -> <='],
    [/\batmost\b/gi, '<=', 'atmost -> <='],
    [/\bis greater than\b/gi, '>', 'is greater than -> >'],
    [/\bis less than\b/gi, '<', 'is less than -> <'],
    [/\bis more than\b/gi, '>', 'is more than -> >'],
    [/\bis above\b/gi, '>', 'is above -> >'],
    [/\bis below\b/gi, '<', 'is below -> <'],
    [/\bgreater than\b/gi, '>', 'greater than -> >'],
    [/\bgreter than\b/gi, '>', 'greter than -> >'],
    [/\bgreater then\b/gi, '>', 'greater then -> >'],
    [/\bmore than\b/gi, '>', 'more than -> >'],
    [/\bmore then\b/gi, '>', 'more then -> >'],
    [/\bhigher than\b/gi, '>', 'higher than -> >'],
    [/\bhigher then\b/gi, '>', 'higher then -> >'],
    [/\bless than\b/gi, '<', 'less than -> <'],
    [/\bless then\b/gi, '<', 'less then -> <'],
    [/\bsmaller than\b/gi, '<', 'smaller than -> <'],
    [/\babove\b/gi, '>', 'above -> >'],
    [/\bbelow\b/gi, '<', 'below -> <'],
    [/\bgreter\b/gi, '>', 'greter -> >'],
    [/\bequals to\b/gi, '=', 'equals to -> ='],
    [/\bis equal to\b/gi, '=', 'is equal to -> ='],
    [/\bnot equal to\b/gi, '!=', 'not equal to -> !='],
    [/\bstarting with\b/gi, 'LIKE_START', 'starting with -> LIKE %'],
    [/\bending with\b/gi, 'LIKE_END', 'ending with -> LIKE %'],
    [/\bdescending\s+order\b/gi, 'DESC', 'descending order -> DESC'],
    [/\bascending\s+order\b/gi, 'ASC', 'ascending order -> ASC'],
    [/\bin\s+descending\s+(\w+)\s+order\b/gi, 'ORDER BY $1 DESC', 'in descending [col] order -> ORDER BY [col] DESC'],
    [/\bin\s+ascending\s+(\w+)\s+order\b/gi, 'ORDER BY $1 ASC', 'in ascending [col] order -> ORDER BY [col] ASC'],
    [/\bdescending\b/gi, 'DESC', 'descending -> DESC'],
    [/\bascending\b/gi, 'ASC', 'ascending -> ASC'],
    [/\btotal number of\b/gi, 'COUNT', 'total number of -> COUNT'],
    [/\baverage\b/gi, 'AVG', 'average -> AVG'],
    [/\bmaximum\b/gi, 'MAX', 'maximum -> MAX'],
    [/\bminimum\b/gi, 'MIN', 'minimum -> MIN'],
    [/\bhighest\b/gi, 'MAX', 'highest -> MAX'],
    [/\blowest\b/gi, 'MIN', 'lowest -> MIN']
  ];

  for (const [regex, replacement, desc] of phraseMappings) {
    if (regex.test(text)) {
      text = text.replace(regex, replacement);
      identifiedPhrases.push({ phrase: desc.split(' -> ')[0], mappedTo: replacement });
      transformations.push(`Standardized phrase: ${desc}`);
    }
  }

  // Normalize excessive whitespace
  const normalizedInput = text.replace(/\s+/g, ' ').trim();
  transformations.push(`Final normalized representation: "${normalizedInput}"`);

  return {
    originalInput,
    normalizedInput,
    identifiedPhrases,
    transformations
  };
}
