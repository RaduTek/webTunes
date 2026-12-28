import { useState } from 'react';
import { createTypeAhead } from '@/utils/typeAhead';

/** A type-to-jump query of one list's own; see createTypeAhead. */
export function useTypeAhead() {
    const [typeAhead] = useState(createTypeAhead);
    return typeAhead;
}
