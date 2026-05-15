export class ReconciliationUtil {
  static mergeDealState(hubspotDeal: any, llmDeal: any): any {
    const hubspotProps = hubspotDeal?.properties || hubspotDeal || {};
    const llmProps = llmDeal?.properties || llmDeal || {};

    const merged = { ...llmProps, ...hubspotProps };

    if (hubspotProps.amount) {
      merged.amount = hubspotProps.amount;
    } else if (llmProps.value || llmProps.amount) {
      merged.amount = llmProps.value || llmProps.amount;
    }

    if (hubspotProps.closedate) {
      merged.closedate = hubspotProps.closedate;
    } else if (llmProps.closeDate || llmProps.closedate) {
      merged.closedate = llmProps.closeDate || llmProps.closedate;
    }

    if (hubspotProps.dealname) {
      merged.dealname = hubspotProps.dealname;
    } else if (llmProps.name || llmProps.dealname) {
      merged.dealname = llmProps.name || llmProps.dealname;
    }

    return merged;
  }
}
