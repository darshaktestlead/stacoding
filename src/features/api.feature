@api
Feature: OpenLibrary API validation

  Scenario: Validate response, results count, correctness and thumbnail images
    Given I send a GET request to the OpenLibrary Books API
    Then the response status should be 200
    And the response time should be under 1500 ms
    And the response should contain 3 book records
    And the book records should include the expected keys
    And the thumbnail images should match the stored baseline images
