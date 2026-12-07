export class AssertionError extends Error {
    constructor(message: string) {
        super(message);
        // Not "AssertionError": Jest treats that name as Node's assert.AssertionError
        // and prints misleading expected/received diffs instead of this message.
        this.name = 'AssertError';
    }
}
