import {within} from '@testing-library/dom'
import {expect} from 'chai'

export interface AssertGovUKSummaryList {
	rows: {expKey: string, expValue: string}[]
}

export function assertGovUKSummaryList(htmlElement: HTMLElement, assertions: AssertGovUKSummaryList) {
	const rowElems = htmlElement.getElementsByClassName('govuk-summary-list__row')
	for (let i = 0; i < rowElems.length; i++) {
		const { getByText } = within(rowElems[i] as HTMLElement);
		const row = assertions.rows[i]
		expect(getByText(row.expKey)).to.exist
		expect(getByText(row.expValue)).to.exist
	}
}