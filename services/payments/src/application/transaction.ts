export abstract class Transaction {
  abstract run<T>(work: () => Promise<T>): Promise<T>
}
