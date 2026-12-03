import recipesData from './recipes.json';
import type { Person, PersonId } from '../types/recipe';

export const PEOPLE = recipesData.people as Person[];

export function getPersonName(personId: PersonId | undefined): string {
  return PEOPLE.find((person) => person.id === personId)?.name ?? 'Bez nazwy';
}
