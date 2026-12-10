import {DateStartEndCommand, transformDate} from '../../command/dateStartEndCommand'
import {DashboardTimePeriodType} from './dashboardTimePeriod'
import {ValidateIf} from 'class-validator'

const validateIfCustom = (o: any) => {
	return o.timePeriod === 'custom'
}

export class CourseCompletionsFilterModel extends DateStartEndCommand {

	constructor(timePeriod: DashboardTimePeriodType, startDay?: string, startMonth?: string,
				startYear?: string, endDay?: string, endMonth?: string, endYear?: string,
				errors?: {fields: any, size: any}) {
		super(startDay, startMonth, startYear, endDay, endMonth, endYear, errors)
		this.timePeriod = timePeriod
	}

	public timePeriod: DashboardTimePeriodType = 'today'

	public getErrorMsg(startEnd: 'start' | 'end'): string | undefined {
		const errors = this.errors
		if (errors) {
			for (const error of Object.keys(errors.fields)) {
				if (error.includes(startEnd)) {
					return errors.fields[error][0]
				}
			}
		}
	}

	@ValidateIf(validateIfCustom)
	declare startDay?: string

	@ValidateIf(validateIfCustom)
	declare startMonth?: string

	@ValidateIf(validateIfCustom)
	declare startYear?: string

	@ValidateIf(validateIfCustom)
	declare endDay?: string

	@ValidateIf(validateIfCustom)
	declare endMonth?: string

	@ValidateIf(validateIfCustom)
	declare endYear?: string

	@ValidateIf(validateIfCustom)
	@ValidateIf((object) => {
		return transformDate(object.endDay,  object.endMonth, object.endYear).isValid()
	})
	declare startDate?: string
	@ValidateIf(validateIfCustom)
	declare endDate?: string

	public remove: string

}
