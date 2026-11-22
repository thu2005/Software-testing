param(
    [ValidateSet("Probe", "Load", "Stress", "Spike", "Endurance")]
    [string]$Scenario = "Probe",
    [ValidateRange(1, 1000)]
    [int]$LoadThreads = 1,
    [string]$OutputPath = ""
)

$ErrorActionPreference = "Stop"
$hw05Root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
if ([string]::IsNullOrWhiteSpace($OutputPath)) {
    $date = Get-Date -Format "yyyyMMdd"
    $name = if ($Scenario -eq "Probe") { "23120170_Calibration_Probe.jmx" } else { "23120170_${Scenario}_${date}.jmx" }
    $OutputPath = Join-Path $hw05Root "perf/plans/jmeter/$name"
}

function New-HttpAssertion {
    param([string]$Name = "Assert HTTP 200")
    return @"
          <ResponseAssertion guiclass="AssertionGui" testclass="ResponseAssertion" testname="$Name" enabled="true">
            <collectionProp name="Asserion.test_strings"><stringProp name="200">200</stringProp></collectionProp>
            <stringProp name="Assertion.test_field">Assertion.response_code</stringProp>
            <boolProp name="Assertion.assume_success">false</boolProp><intProp name="Assertion.test_type">8</intProp>
          </ResponseAssertion><hashTree/>
"@
}

function New-SamplerTree {
    $http = New-HttpAssertion
    return @"
        <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="01 Login" enabled="true">
          <boolProp name="HTTPSampler.postBodyRaw">true</boolProp><elementProp name="HTTPsampler.Arguments" elementType="Arguments"><collectionProp name="Arguments.arguments"><elementProp name="" elementType="HTTPArgument"><boolProp name="HTTPArgument.always_encode">false</boolProp><stringProp name="Argument.value">{&quot;email&quot;:&quot;`${adminEmail}&quot;,&quot;password&quot;:&quot;`${adminPassword}&quot;}</stringProp><stringProp name="Argument.metadata">=</stringProp></elementProp></collectionProp></elementProp>
          <stringProp name="HTTPSampler.path">/api/login</stringProp><stringProp name="HTTPSampler.method">POST</stringProp><boolProp name="HTTPSampler.follow_redirects">true</boolProp><boolProp name="HTTPSampler.use_keepalive">true</boolProp>
        </HTTPSamplerProxy><hashTree>
          <JSONPostProcessor guiclass="JSONPostProcessorGui" testclass="JSONPostProcessor" testname="Extract JWT" enabled="true"><stringProp name="JSONPostProcessor.referenceNames">token</stringProp><stringProp name="JSONPostProcessor.jsonPathExprs">`$.token</stringProp><stringProp name="JSONPostProcessor.match_numbers">1</stringProp><stringProp name="JSONPostProcessor.defaultValues">EXTRACTION_FAILED</stringProp></JSONPostProcessor><hashTree/>
$http          <JSR223Assertion guiclass="TestBeanGUI" testclass="JSR223Assertion" testname="Assert admin login semantics" enabled="true"><stringProp name="scriptLanguage">groovy</stringProp><stringProp name="script"><![CDATA[def body = new groovy.json.JsonSlurper().parseText(prev.getResponseDataAsString()); if (!body.token || body.user?.role != 'admin' || vars.get('token') == 'EXTRACTION_FAILED') { AssertionResult.setFailure(true); AssertionResult.setFailureMessage('Login did not return an admin JWT') }]]></stringProp></JSR223Assertion><hashTree/>
        </hashTree>
        <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="02 Coupons List - Baseline" enabled="true"><elementProp name="HTTPsampler.Arguments" elementType="Arguments"><collectionProp name="Arguments.arguments"/></elementProp><stringProp name="HTTPSampler.path">/api/coupons</stringProp><stringProp name="HTTPSampler.method">GET</stringProp><boolProp name="HTTPSampler.use_keepalive">true</boolProp></HTTPSamplerProxy><hashTree>
          <HeaderManager guiclass="HeaderPanel" testclass="HeaderManager" testname="Bearer JWT" enabled="true"><collectionProp name="HeaderManager.headers"><elementProp name="Authorization" elementType="Header"><stringProp name="Header.name">Authorization</stringProp><stringProp name="Header.value">Bearer `${token}</stringProp></elementProp></collectionProp></HeaderManager><hashTree/>
$http          <JSR223Assertion guiclass="TestBeanGUI" testclass="JSR223Assertion" testname="Assert baseline array" enabled="true"><stringProp name="scriptLanguage">groovy</stringProp><stringProp name="script"><![CDATA[def body = new groovy.json.JsonSlurper().parseText(prev.getResponseDataAsString()); if (!(body instanceof List)) { AssertionResult.setFailure(true); AssertionResult.setFailureMessage('Coupon list is not an array') }]]></stringProp></JSR223Assertion><hashTree/>
        </hashTree>
        <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="03 Create Coupon" enabled="true"><boolProp name="HTTPSampler.postBodyRaw">true</boolProp><elementProp name="HTTPsampler.Arguments" elementType="Arguments"><collectionProp name="Arguments.arguments"><elementProp name="" elementType="HTTPArgument"><boolProp name="HTTPArgument.always_encode">false</boolProp><stringProp name="Argument.value">{&quot;code&quot;:&quot;`${couponCode}&quot;,&quot;type&quot;:&quot;`${type}&quot;,&quot;discount_value&quot;:`${discountValue},&quot;min_order_amount&quot;:`${minOrderAmount},&quot;expired_at&quot;:&quot;`${expiredAt}&quot;,&quot;max_uses_per_user&quot;:`${maxUsesPerUser}}</stringProp><stringProp name="Argument.metadata">=</stringProp></elementProp></collectionProp></elementProp><stringProp name="HTTPSampler.path">/api/admin/coupons</stringProp><stringProp name="HTTPSampler.method">POST</stringProp><boolProp name="HTTPSampler.use_keepalive">true</boolProp></HTTPSamplerProxy><hashTree>
          <JSR223PreProcessor guiclass="TestBeanGUI" testclass="JSR223PreProcessor" testname="Build unique couponCode after CSV read" enabled="true"><stringProp name="scriptLanguage">groovy</stringProp><stringProp name="script"><![CDATA[vars.put('couponCode', props.getProperty('run_id', 'H5') + vars.get('couponSuffix'))]]></stringProp></JSR223PreProcessor><hashTree/>
          <HeaderManager guiclass="HeaderPanel" testclass="HeaderManager" testname="Bearer JWT" enabled="true"><collectionProp name="HeaderManager.headers"><elementProp name="Authorization" elementType="Header"><stringProp name="Header.name">Authorization</stringProp><stringProp name="Header.value">Bearer `${token}</stringProp></elementProp></collectionProp></HeaderManager><hashTree/>
          <JSONPostProcessor guiclass="JSONPostProcessorGui" testclass="JSONPostProcessor" testname="Extract couponId" enabled="true"><stringProp name="JSONPostProcessor.referenceNames">couponId</stringProp><stringProp name="JSONPostProcessor.jsonPathExprs">`$.id</stringProp><stringProp name="JSONPostProcessor.match_numbers">1</stringProp><stringProp name="JSONPostProcessor.defaultValues">EXTRACTION_FAILED</stringProp></JSONPostProcessor><hashTree/>
$http          <JSR223Assertion guiclass="TestBeanGUI" testclass="JSR223Assertion" testname="Assert create semantics" enabled="true"><stringProp name="scriptLanguage">groovy</stringProp><stringProp name="script"><![CDATA[def body = new groovy.json.JsonSlurper().parseText(prev.getResponseDataAsString()); if (body.message != 'Coupon created' || !(vars.get('couponId') ==~ /\d+/)) { AssertionResult.setFailure(true); AssertionResult.setFailureMessage('Create response has no usable coupon id') }]]></stringProp></JSR223Assertion><hashTree/>
        </hashTree>
        <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="04 Verify Coupon Created" enabled="true"><elementProp name="HTTPsampler.Arguments" elementType="Arguments"><collectionProp name="Arguments.arguments"/></elementProp><stringProp name="HTTPSampler.path">/api/coupons</stringProp><stringProp name="HTTPSampler.method">GET</stringProp><boolProp name="HTTPSampler.use_keepalive">true</boolProp></HTTPSamplerProxy><hashTree>
          <HeaderManager guiclass="HeaderPanel" testclass="HeaderManager" testname="Bearer JWT" enabled="true"><collectionProp name="HeaderManager.headers"><elementProp name="Authorization" elementType="Header"><stringProp name="Header.name">Authorization</stringProp><stringProp name="Header.value">Bearer `${token}</stringProp></elementProp></collectionProp></HeaderManager><hashTree/>
$http          <JSR223Assertion guiclass="TestBeanGUI" testclass="JSR223Assertion" testname="Assert created coupon appears once" enabled="true"><stringProp name="scriptLanguage">groovy</stringProp><stringProp name="script"><![CDATA[def body = new groovy.json.JsonSlurper().parseText(prev.getResponseDataAsString()); def hits = body.findAll { it.id.toString() == vars.get('couponId') && it.code == vars.get('couponCode') }; if (hits.size() != 1) { AssertionResult.setFailure(true); AssertionResult.setFailureMessage('Created coupon was not visible exactly once') }]]></stringProp></JSR223Assertion><hashTree/>
        </hashTree>
        <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="05 Delete Coupon" enabled="true"><elementProp name="HTTPsampler.Arguments" elementType="Arguments"><collectionProp name="Arguments.arguments"/></elementProp><stringProp name="HTTPSampler.path">/api/admin/coupons/`${couponId}</stringProp><stringProp name="HTTPSampler.method">DELETE</stringProp><boolProp name="HTTPSampler.use_keepalive">true</boolProp></HTTPSamplerProxy><hashTree>
          <HeaderManager guiclass="HeaderPanel" testclass="HeaderManager" testname="Bearer JWT" enabled="true"><collectionProp name="HeaderManager.headers"><elementProp name="Authorization" elementType="Header"><stringProp name="Header.name">Authorization</stringProp><stringProp name="Header.value">Bearer `${token}</stringProp></elementProp></collectionProp></HeaderManager><hashTree/>
$http          <JSR223Assertion guiclass="TestBeanGUI" testclass="JSR223Assertion" testname="Assert delete semantics" enabled="true"><stringProp name="scriptLanguage">groovy</stringProp><stringProp name="script"><![CDATA[def body = new groovy.json.JsonSlurper().parseText(prev.getResponseDataAsString()); if (body.message != 'Coupon deleted') { AssertionResult.setFailure(true); AssertionResult.setFailureMessage('Delete confirmation missing') }]]></stringProp></JSR223Assertion><hashTree/>
        </hashTree>
        <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="06 Verify Coupon Deleted" enabled="true"><elementProp name="HTTPsampler.Arguments" elementType="Arguments"><collectionProp name="Arguments.arguments"/></elementProp><stringProp name="HTTPSampler.path">/api/coupons</stringProp><stringProp name="HTTPSampler.method">GET</stringProp><boolProp name="HTTPSampler.use_keepalive">true</boolProp></HTTPSamplerProxy><hashTree>
          <HeaderManager guiclass="HeaderPanel" testclass="HeaderManager" testname="Bearer JWT" enabled="true"><collectionProp name="HeaderManager.headers"><elementProp name="Authorization" elementType="Header"><stringProp name="Header.name">Authorization</stringProp><stringProp name="Header.value">Bearer `${token}</stringProp></elementProp></collectionProp></HeaderManager><hashTree/>
$http          <JSR223Assertion guiclass="TestBeanGUI" testclass="JSR223Assertion" testname="Assert cleanup semantics" enabled="true"><stringProp name="scriptLanguage">groovy</stringProp><stringProp name="script"><![CDATA[def body = new groovy.json.JsonSlurper().parseText(prev.getResponseDataAsString()); def remains = body.any { it.id.toString() == vars.get('couponId') || it.code == vars.get('couponCode') }; if (remains) { AssertionResult.setFailure(true); AssertionResult.setFailureMessage('Deleted coupon remains visible') }]]></stringProp></JSR223Assertion><hashTree/>
          <UniformRandomTimer guiclass="UniformRandomTimerGui" testclass="UniformRandomTimer" testname="Think time" enabled="true"><stringProp name="ConstantTimer.delay">`${__P(think_delay,50)}</stringProp><stringProp name="RandomTimer.range">`${__P(think_range,100)}</stringProp></UniformRandomTimer><hashTree/>
        </hashTree>
"@
}

function New-ThreadGroup {
    param([string]$Name, [string]$Threads, [string]$Ramp, [string]$Duration, [string]$Delay = "0")
    $samplers = New-SamplerTree
    return @"
      <ThreadGroup guiclass="ThreadGroupGui" testclass="ThreadGroup" testname="$Name" enabled="true">
        <stringProp name="ThreadGroup.on_sample_error">continue</stringProp><elementProp name="ThreadGroup.main_controller" elementType="LoopController" guiclass="LoopControlPanel" testclass="LoopController" testname="Loop Controller" enabled="true"><boolProp name="LoopController.continue_forever">true</boolProp><intProp name="LoopController.loops">-1</intProp></elementProp>
        <stringProp name="ThreadGroup.num_threads">$Threads</stringProp><stringProp name="ThreadGroup.ramp_time">$Ramp</stringProp><boolProp name="ThreadGroup.scheduler">true</boolProp><stringProp name="ThreadGroup.duration">$Duration</stringProp><stringProp name="ThreadGroup.delay">$Delay</stringProp><boolProp name="ThreadGroup.same_user_on_next_iteration">false</boolProp>
      </ThreadGroup><hashTree>
$samplers      </hashTree>
"@
}

$groups = switch ($Scenario) {
    "Probe" { New-ThreadGroup "Calibration Probe" '${__P(probe_threads,1)}' '${__P(probe_ramp,1)}' '${__P(probe_duration,20)}' }
    "Load" { New-ThreadGroup "Load - stable below knee" "`${__P(load_threads,$LoadThreads)}" "`${__P(load_ramp,$([Math]::Min($LoadThreads, 120)))}" '${__P(load_duration,360)}' }
    "Stress" {
        $half = [Math]::Max(1, [Math]::Ceiling($LoadThreads / 2))
        $oneHalf = [Math]::Ceiling($LoadThreads * 1.5)
        (New-ThreadGroup "Stress stage 1 - 0.5x" "`${__P(stress_s1_threads,$half)}" '${__P(stress_s1_ramp,4)}' '${__P(stress_stage_duration,90)}' '${__P(stress_s1_delay,0)}') +
        (New-ThreadGroup "Stress stage 2 - 1.0x" "`${__P(stress_s2_threads,$LoadThreads)}" '${__P(stress_s2_ramp,8)}' '${__P(stress_stage_duration,90)}' '${__P(stress_s2_delay,90)}') +
        (New-ThreadGroup "Stress stage 3 - 1.5x" "`${__P(stress_s3_threads,$oneHalf)}" '${__P(stress_s3_ramp,12)}' '${__P(stress_stage_duration,90)}' '${__P(stress_s3_delay,180)}') +
        (New-ThreadGroup "Stress stage 4 - 2.0x" "`${__P(stress_s4_threads,$($LoadThreads * 2))}" '${__P(stress_s4_ramp,16)}' '${__P(stress_stage_duration,90)}' '${__P(stress_s4_delay,270)}')
    }
    "Spike" {
        (New-ThreadGroup "Spike baseline" "`${__P(spike_base_threads,$LoadThreads)}" '${__P(spike_base_ramp,8)}' '${__P(spike_total_duration,300)}' '${__P(spike_base_delay,0)}') +
        (New-ThreadGroup "Spike burst 1 additive 2x" "`${__P(spike_burst_threads,$($LoadThreads * 2))}" '${__P(spike_burst_ramp,5)}' '${__P(spike_burst_duration,30)}' '${__P(spike_burst1_delay,75)}') +
        (New-ThreadGroup "Spike burst 2 additive 2x" "`${__P(spike_burst_threads,$($LoadThreads * 2))}" '${__P(spike_burst_ramp,5)}' '${__P(spike_burst_duration,30)}' '${__P(spike_burst2_delay,195)}')
    }
    "Endurance" {
        New-ThreadGroup "Endurance - sustained stable load" "`${__P(endurance_threads,$LoadThreads)}" "`${__P(endurance_ramp,$([Math]::Min($LoadThreads, 120)))}" '${__P(endurance_duration,900)}'
    }
}

$listener = switch ($Scenario) {
    "Load" { '<ResultCollector guiclass="SummaryReport" testclass="ResultCollector" testname="Summary Report" enabled="true"><boolProp name="ResultCollector.error_logging">false</boolProp><stringProp name="filename"></stringProp></ResultCollector><hashTree/>' }
    "Stress" { '<ResultCollector guiclass="StatVisualizer" testclass="ResultCollector" testname="Aggregate Report" enabled="true"><boolProp name="ResultCollector.error_logging">false</boolProp><stringProp name="filename"></stringProp></ResultCollector><hashTree/>' }
    "Spike" { '<ResultCollector guiclass="ViewResultsFullVisualizer" testclass="ResultCollector" testname="View Results Tree" enabled="true"><boolProp name="ResultCollector.error_logging">true</boolProp><stringProp name="filename"></stringProp></ResultCollector><hashTree/>' }
    "Endurance" { '<ResultCollector guiclass="SummaryReport" testclass="ResultCollector" testname="Endurance Summary Report" enabled="true"><boolProp name="ResultCollector.error_logging">false</boolProp><stringProp name="filename"></stringProp></ResultCollector><hashTree/>' }
    default { '' }
}

$cleanup = @'
      <PostThreadGroup guiclass="PostThreadGroupGui" testclass="PostThreadGroup" testname="99 TearDown - remove run-owned coupons" enabled="true">
        <stringProp name="ThreadGroup.on_sample_error">stoptest</stringProp>
        <elementProp name="ThreadGroup.main_controller" elementType="LoopController" guiclass="LoopControlPanel" testclass="LoopController" testname="Loop Controller" enabled="true"><boolProp name="LoopController.continue_forever">false</boolProp><stringProp name="LoopController.loops">1</stringProp></elementProp>
        <stringProp name="ThreadGroup.num_threads">1</stringProp><stringProp name="ThreadGroup.ramp_time">1</stringProp><boolProp name="ThreadGroup.scheduler">false</boolProp><stringProp name="ThreadGroup.duration"></stringProp><stringProp name="ThreadGroup.delay"></stringProp><boolProp name="ThreadGroup.same_user_on_next_iteration">true</boolProp>
      </PostThreadGroup><hashTree>
        <JSR223Sampler guiclass="TestBeanGUI" testclass="JSR223Sampler" testname="99 Cleanup coupons by run_id prefix" enabled="true">
          <stringProp name="scriptLanguage">groovy</stringProp><stringProp name="script"><![CDATA[
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import groovy.json.JsonOutput
import groovy.json.JsonSlurper

def host = props.getProperty('base_host', 'localhost')
def port = props.getProperty('base_port', '3000')
def base = "http://${host}:${port}"
def client = HttpClient.newBuilder().build()
def loginBody = JsonOutput.toJson([email: props.getProperty('admin_email', 'admin@eshop.com'), password: System.getenv('ESHOP_ADMIN_PASSWORD') ?: ''])
def loginRequest = HttpRequest.newBuilder(URI.create(base + '/api/login')).header('Content-Type', 'application/json').POST(HttpRequest.BodyPublishers.ofString(loginBody)).build()
def loginResponse = client.send(loginRequest, HttpResponse.BodyHandlers.ofString())
if (loginResponse.statusCode() != 200) { throw new IllegalStateException('TearDown login failed: HTTP ' + loginResponse.statusCode()) }
def token = new JsonSlurper().parseText(loginResponse.body()).token
def listRequest = HttpRequest.newBuilder(URI.create(base + '/api/coupons')).header('Authorization', 'Bearer ' + token).GET().build()
def listResponse = client.send(listRequest, HttpResponse.BodyHandlers.ofString())
if (listResponse.statusCode() != 200) { throw new IllegalStateException('TearDown list failed: HTTP ' + listResponse.statusCode()) }
def prefix = props.getProperty('run_id', 'H5UNSET')
def owned = new JsonSlurper().parseText(listResponse.body()).findAll { it.code?.toString()?.startsWith(prefix) }
owned.each { coupon ->
    def request = HttpRequest.newBuilder(URI.create(base + '/api/admin/coupons/' + coupon.id)).header('Authorization', 'Bearer ' + token).DELETE().build()
    def response = client.send(request, HttpResponse.BodyHandlers.ofString())
    if (response.statusCode() != 200) { throw new IllegalStateException('TearDown delete failed for id ' + coupon.id + ': HTTP ' + response.statusCode()) }
}
SampleResult.setResponseCode('200')
SampleResult.setResponseMessage('Removed ' + owned.size() + ' run-owned coupon(s)')
SampleResult.setSuccessful(true)
SampleResult.setIgnore()
]]></stringProp>
        </JSR223Sampler><hashTree/>
      </hashTree>
'@

$xml = @"
<?xml version="1.0" encoding="UTF-8"?>
<jmeterTestPlan version="1.2" properties="5.0" jmeter="5.6.3"><hashTree>
  <TestPlan guiclass="TestPlanGui" testclass="TestPlan" testname="23120170 - Coupon Management - $Scenario" enabled="true"><stringProp name="TestPlan.comments">Admin Login - Coupons List - Create - Verify - Delete - Verify cleanup.</stringProp><boolProp name="TestPlan.functional_mode">false</boolProp><boolProp name="TestPlan.tearDown_on_shutdown">true</boolProp><boolProp name="TestPlan.serialize_threadgroups">false</boolProp>
    <elementProp name="TestPlan.user_defined_variables" elementType="Arguments" guiclass="ArgumentsPanel" testclass="Arguments" testname="Variables" enabled="true"><collectionProp name="Arguments.arguments">
      <elementProp name="adminEmail" elementType="Argument"><stringProp name="Argument.name">adminEmail</stringProp><stringProp name="Argument.value">`${__P(admin_email,admin@eshop.com)}</stringProp><stringProp name="Argument.metadata">=</stringProp></elementProp>
      <elementProp name="adminPassword" elementType="Argument"><stringProp name="Argument.name">adminPassword</stringProp><stringProp name="Argument.value">`${__groovy(System.getenv('ESHOP_ADMIN_PASSWORD') ?: '',)}</stringProp><stringProp name="Argument.metadata">=</stringProp></elementProp>
    </collectionProp></elementProp><stringProp name="TestPlan.user_define_classpath"></stringProp>
  </TestPlan><hashTree>
    <ConfigTestElement guiclass="HttpDefaultsGui" testclass="ConfigTestElement" testname="HTTP Request Defaults" enabled="true"><elementProp name="HTTPsampler.Arguments" elementType="Arguments"><collectionProp name="Arguments.arguments"/></elementProp><stringProp name="HTTPSampler.domain">`${__P(base_host,localhost)}</stringProp><stringProp name="HTTPSampler.port">`${__P(base_port,3000)}</stringProp><stringProp name="HTTPSampler.protocol">http</stringProp><stringProp name="HTTPSampler.connect_timeout">5000</stringProp><stringProp name="HTTPSampler.response_timeout">30000</stringProp></ConfigTestElement><hashTree/>
    <HeaderManager guiclass="HeaderPanel" testclass="HeaderManager" testname="JSON Header" enabled="true"><collectionProp name="HeaderManager.headers"><elementProp name="Content-Type" elementType="Header"><stringProp name="Header.name">Content-Type</stringProp><stringProp name="Header.value">application/json</stringProp></elementProp></collectionProp></HeaderManager><hashTree/>
    <CSVDataSet guiclass="TestBeanGUI" testclass="CSVDataSet" testname="CSV - unique coupon payloads" enabled="true"><stringProp name="filename">`${__P(data_file,../../data/coupons.csv)}</stringProp><stringProp name="fileEncoding">UTF-8</stringProp><stringProp name="variableNames">couponSuffix,type,discountValue,minOrderAmount,expiredAt,maxUsesPerUser</stringProp><boolProp name="ignoreFirstLine">true</boolProp><stringProp name="delimiter">,</stringProp><boolProp name="quotedData">true</boolProp><boolProp name="recycle">false</boolProp><boolProp name="stopThread">true</boolProp><stringProp name="shareMode">shareMode.all</stringProp></CSVDataSet><hashTree/>
$groups$cleanup$listener  </hashTree>
</hashTree></jmeterTestPlan>
"@

$directory = Split-Path -Parent $OutputPath
New-Item -ItemType Directory -Force -Path $directory | Out-Null
[System.IO.File]::WriteAllText($OutputPath, $xml, [System.Text.UTF8Encoding]::new($false))
Write-Output "Generated $Scenario plan: $OutputPath"
