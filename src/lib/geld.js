// Geld telt de app in hele centen op, zodat afrondingsfouten zich nooit opstapelen.
export const centen = (euro) => Math.round((euro + Number.EPSILON) * 100);
export const uitCenten = (c) => c / 100;
/** Telt bedragen in euro op zonder kommafouten. */
export const tel = (lijst, f = (x) => x) => uitCenten(lijst.reduce((s, x) => s + centen(f(x)), 0));
export const min = (a, ...rest) => uitCenten(rest.reduce((s, x) => s - centen(x), centen(a)));
