import { playbookRules, ruleForAi } from "../data/playbook.ts";
import type { ContractDetails } from "../lib/reviewTypes.ts";

/** Words contracts use for the two sides. Only wrong when this contract never uses them. */
const roles = ["Customer", "Client", "Buyer", "Purchaser", "Vendor", "Supplier", "Provider", "Seller", "Contractor", "Licensor", "Licensee"];
const openers = new Set(["this", "the", "a", "an", "between", "and", "by", "with"]);

/** One capitalised word of a name, such as "Acme", "J.P." or "&". */
const nameWord = String.raw`(?:\p{Lu}[\p{L}\p{N}.'\u2019-]*|&|of)`;
const beforeLabel = new RegExp(String.raw`((?:${nameWord},?\s+){1,8})\((?=[^()]{0,60}["\u201C])`, "gu");
const withLegalForm = new RegExp(
  String.raw`(?:${nameWord},?\s+){1,8}(?:Inc|Ltd|Limited|LLC|LLP|PLC|Plc|GmbH|AG|Corp|Corporation|Pvt)(?![\p{L}\p{N}])`,
  "gu",
);

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Is this whole word or name in the text? "Acme's" counts as "Acme". */
const has = (text: string, name: string, flags = "u") =>
  new RegExp(String.raw`(?<![\p{L}\p{N}@.])${escape(name).replace(/\s+/g, "\\s+")}(?![\p{L}\p{N}])`, flags).test(text);

/** Terms the contract defines in quote marks, such as "Customer". */
function definedTerms(contract: string): Set<string> {
  return new Set([...contract.matchAll(/["\u201C]([^"\u201C\u201D\n]{2,40})["\u201D]/g)].map((match) => match[1].trim().toLowerCase()));
}

/** Names written in the rulebook itself: a capital letter in the middle of a sentence. "Net 30" is not a name. */
export function rulebookNames(text: string): string[] {
  return [...new Set([...text.matchAll(/(?<=[\p{Ll},;]\s|\()\p{Lu}\p{L}{2,}(?!\p{L}|\s*\d)/gu)].map(([name]) => name))];
}

/**
 * Returns a check for new wording: which party name does it use that the clause does not?
 * The contract's own defined terms are always fine, because a mutual clause may need the other side.
 * Real names, and names from the rulebook, are only fine when the clause already uses them.
 */
export function partyNameCheck(
  contract: string,
  details: Pick<ContractDetails, "vendor" | "customer">,
  rulebook: string = playbookRules.map(ruleForAi).join("\n"),
): (newWording: string, clause: string) => string | null {
  const defined = definedTerms(contract);
  const isRole = (word: string) => roles.some((role) => role.toLowerCase() === word.toLowerCase());
  const names = new Set<string>();

  const found = [
    ...[...contract.matchAll(beforeLabel)].map((match) => match[1]),
    ...[...contract.matchAll(withLegalForm)].map(([name]) => name),
    details.vendor ?? "",
    details.customer ?? "",
  ];
  for (const raw of found) {
    const words = raw.trim().replace(/,$/, "").split(/\s+/);
    while (words.length > 0 && openers.has(words[0].toLowerCase())) words.shift();
    if (words.length === 0 || /^(agreement|contract)$/i.test(words.at(-1)!)) continue;
    if (words.length > 1) names.add(words.join(" ").replace(/\.$/, ""));
    // The short form people use, such as "Acme" for "Acme Foods Ltd.". An ordinary word is not a name.
    const short = words[0].replace(/[.,]$/, "");
    if (short.length >= 3 && !isRole(short) && !has(contract, short.toLowerCase())) names.add(short);
  }
  for (const name of rulebookNames(rulebook)) if (!isRole(name)) names.add(name);

  return (newWording, clause) => {
    for (const name of names) {
      if (defined.has(name.toLowerCase()) || has(clause, name, "iu")) continue;
      if (has(newWording, name) || has(newWording, name.toUpperCase())) return name;
    }
    return roles.find((role) => has(newWording, role) && !has(contract, role, "iu")) ?? null;
  };
}
