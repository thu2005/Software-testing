# AI-Driven API Test Generator — Pseudocode Draft

**Status:** Human-reviewed 04/12/2026 — `VALID` as the M1 pseudocode draft. The submitted diagram must
still be designed and drawn by the student; this file does not create or substitute for it.

## Inputs and outputs

Inputs: selected endpoint, API specification, matching FR/SEC requirements, fixture capabilities, and
student ID. Outputs: contract, AI-generated case table, data JSON, audit-ready rows, student-extension
slots, and execution traceability.

## Pseudocode

```text
function generate_api_suite(endpoint, api_spec, requirements, fixture_catalog):
    contract = parse_spec(endpoint, api_spec, requirements)
    contract.mark_every_missing_detail("unspecified")
    emit(contract)

    generated_cases = []
    for parameter in contract.parameters:
        partitions = choose_applicable_partitions(parameter.type, parameter.constraints)
        for partition in partitions:
            generated_cases.add(
                build_case(
                    distinct_risk = partition,
                    expected = requirement_supported_or_incomplete(contract, partition),
                    setup = fixture_catalog.setup_for(partition),
                    cleanup = fixture_catalog.cleanup_for(partition)
                )
            )

    security_map = map_exact_sec01_to_sec07(endpoint, requirements)
    generated_cases.add_all(executable_security_cases(security_map))
    record_na_security_rules_with_reason(security_map)

    generated_cases.add_all(schema_cases_from_documented_schema_only(contract))

    if contract.has_documented_state_lifecycle:
        generated_cases.add_all(legal_and_illegal_state_transition_cases(contract))
    else:
        record_state_stage_na_with_reason()

    generated_cases = deduplicate_by_risk_and_oracle(generated_cases)
    assert generated_cases.count >= 35
    assign_sequential_ids(generated_cases)
    emit_ai_generated_table_and_data_json(generated_cases)

    pause_for_student_audit()  // VALID, INVALID, or INCOMPLETE; AI cannot decide
    pause_for_at_least_five_student_cases()  // include Why AI missed this

    validate_collection_and_json_without_execution_claims()
    execute_only_in_isolated_environment_with_student_header()
    attach_real_results_without_changing_requirement_oracles()
```

## Design constraints for the student's diagram

The student should decide and draw the nodes, boundaries, and feedback loops. At minimum, the diagram
needs to make visible: source inputs; the five generation stages; a human-audit gate; student extension;
isolation/setup; Postman/Newman execution; real evidence; and bug triage. AI may review the completed
diagram later but must not draw it.

