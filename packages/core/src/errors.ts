export class ScheduleInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ScheduleInputError'
  }
}
