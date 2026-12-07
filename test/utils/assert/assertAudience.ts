import {assertGovUKSummaryList} from './assertGovUKSummaryList'

export interface AssertAudience {
	expAudienceType: string,
	expOrganisations: string,
	expGrades: string,
	expAreaOfWork: string,
	expInterests: string,
	expRequiredLearning: string,
}

export function assertAudience(elem: HTMLElement, exp: AssertAudience) {
	assertGovUKSummaryList(elem, {
		rows: [
			{
				expKey: 'Audience type',
				expValue: exp.expAudienceType
			},
			{
				expKey: 'Organisations',
				expValue: exp.expOrganisations
			},
			{
				expKey: 'Grades',
				expValue: exp.expGrades
			},
			{
				expKey: 'Area of work',
				expValue: exp.expAreaOfWork
			},
			{
				expKey: 'Interests',
				expValue: exp.expInterests
			},
			{
				expKey: 'Required learning',
				expValue: exp.expRequiredLearning
			}
		]
	})
}